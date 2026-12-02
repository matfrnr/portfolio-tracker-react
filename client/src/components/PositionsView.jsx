import { useState, useMemo } from 'react'
import {
    formatCurrency,
    formatPercent,
    formatQty,
    formatDateFR,
    formatAssetName,
    isCryptoTicker,
    MANUAL_SAVINGS_TICKER,
    MANUAL_CASH_ASSETS,
} from '../lib/portfolio'
import {
    Search,
    RefreshCw,
    TrendingUp,
    TrendingDown,
    ArrowUpDown,
    PlusCircle,
    MinusCircle,
    Edit3,
    SlidersHorizontal,
    Sparkles,
} from 'lucide-react'

function sanitizeDecimalInput(value) {
    const isNegative = String(value).trimStart().startsWith('-')
    const text = String(value).replace(/[^\d.,]/g, '')
    const separatorIndex = text.search(/[.,]/)
    const numberText = separatorIndex < 0
        ? text
        : `${text.slice(0, separatorIndex + 1)}${text.slice(separatorIndex + 1).replace(/[.,]/g, '')}`
    return `${isNegative ? '-' : ''}${numberText}`
}

export default function PositionsView({
    positions = [],
    onRefreshLivePrices,
    isRefreshing,
    lastRefreshTime,
    onQuickAction,
    forexRate = 1.085,
    assetMetadata = {},
    onAssetMetadataChange,
    tagCatalog = [],
    onTagCatalogChange,
    portfolioScope = 'stocks',
    cashData = {},
    transactions = [],
    onEditTransaction,
    onPositionOverrideSave,
    onPositionOverrideClear,
}) {
    const [searchQuery, setSearchQuery] = useState('')
    const [sortField, setSortField] = useState('marketValue')
    const [sortAsc, setSortAsc] = useState(false)
    const [tagDraft, setTagDraft] = useState('')
    const [tagFilter, setTagFilter] = useState('')
    const [editingTicker, setEditingTicker] = useState(null)
    const [positionDraft, setPositionDraft] = useState(null)
    const [positionDraftError, setPositionDraftError] = useState('')

    // Filtrage et tri des positions
    const filteredPositions = useMemo(() => {
        let result = positions.filter((pos) => {
            const query = searchQuery.trim().toLowerCase()
            const rawTags = assetMetadata[pos.ticker]?.tags || []
            const tags = Array.isArray(rawTags) ? rawTags : String(rawTags).split(',').map((tag) => tag.trim())
            if (tagFilter && !tags.includes(tagFilter)) return false
            if (!query) return true
            return (
                pos.ticker.toLowerCase().includes(query) ||
                (pos.name && pos.name.toLowerCase().includes(query))
            )
        })

        result.sort((a, b) => {
            let valA = sortField === 'tags' ? (Array.isArray(assetMetadata[a.ticker]?.tags) ? assetMetadata[a.ticker].tags.join(',') : String(assetMetadata[a.ticker]?.tags || '')) : sortField === 'unrealizedPnL' ? a.unrealizedPnLNative : a[sortField]
            let valB = sortField === 'tags' ? (Array.isArray(assetMetadata[b.ticker]?.tags) ? assetMetadata[b.ticker].tags.join(',') : String(assetMetadata[b.ticker]?.tags || '')) : sortField === 'unrealizedPnL' ? b.unrealizedPnLNative : b[sortField]

            if (typeof valA === 'string') {
                valA = valA.toLowerCase()
                valB = (valB || '').toLowerCase()
                return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA)
            }

            valA = Number(valA || 0)
            valB = Number(valB || 0)
            return sortAsc ? valA - valB : valB - valA
        })

        return result
    }, [positions, searchQuery, sortField, sortAsc, assetMetadata, tagFilter])

    function handleSort(field) {
        if (sortField === field) {
            setSortAsc(!sortAsc)
        } else {
            setSortField(field)
            setSortAsc(false)
        }
    }

    function getEditableTransactions(ticker) {
        const normalizedTicker = String(ticker || '').trim().toUpperCase()
        return transactions
            .filter((transaction) => String(transaction.ticker || '').trim().toUpperCase() === normalizedTicker && ['BUY', 'SELL'].includes(transaction.type))
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    }

    const transactionsToEdit = editingTicker ? getEditableTransactions(editingTicker) : []

    function handlePositionEdit(position) {
        setEditingTicker(position.ticker)
        setPositionDraftError('')
        setPositionDraft({
            ticker: position.ticker,
            quantity: String(position.quantity),
            averageCost: String(position.averageCost),
        })
    }

    function handlePositionDraftChange(field, value) {
        setPositionDraftError('')
        setPositionDraft((current) => ({ ...current, [field]: value }))
    }

    function handlePositionDraftSave(event) {
        event.preventDefault()
        const quantity = Number(String(positionDraft?.quantity || '').replace(',', '.'))
        const averageCost = Number(String(positionDraft?.averageCost || '').replace(',', '.'))
        if (!Number.isFinite(quantity) || !Number.isFinite(averageCost) || quantity < 0.00000001 || averageCost < 0.00000001) {
            setPositionDraftError('La quantité et le PRU doivent être au moins égaux à 0,00000001.')
            return
        }
        onPositionOverrideSave?.(positionDraft.ticker, quantity, averageCost)
        setEditingTicker(null)
        setPositionDraft(null)
    }

    function closePositionEditor() {
        setEditingTicker(null)
        setPositionDraft(null)
        setPositionDraftError('')
    }

    if (portfolioScope === 'savings') {
        const savingsPosition = positions.find((position) => position.isManualSavings || position.ticker === MANUAL_SAVINGS_TICKER)
        const hasManualPerformance = Boolean(savingsPosition?.hasManualPerformance)
        return (
            <div className="card positions-card">
                <div className="positions-header">
                    <div>
                        <h2 className="card-title">Épargne salariale</h2>
                        <p className="card-subtitle">Valeur globale de tes fonds et performance facultative saisies depuis ton relevé.</p>
                    </div>
                </div>
                {savingsPosition ? (
                    <div className="savings-position-summary">
                        <div><span>Valeur actuelle</span><strong>{formatCurrency(savingsPosition.marketValue, 'EUR')}</strong></div>
                        <div><span>Capital de référence</span><strong>{hasManualPerformance ? formatCurrency(savingsPosition.costBasis, 'EUR') : '—'}</strong></div>
                        <div><span>Plus-value / moins-value</span><strong className={hasManualPerformance ? savingsPosition.unrealizedPnL > 0 ? 'text-success' : savingsPosition.unrealizedPnL < 0 ? 'text-danger' : 'text-secondary' : 'text-secondary'}>{hasManualPerformance ? formatCurrency(savingsPosition.unrealizedPnL, 'EUR') : 'Non renseignée'}</strong></div>
                        <p>Pour modifier ces chiffres, ouvre le tableau de bord de l’épargne salariale.</p>
                    </div>
                ) : (
                    <div className="empty-state"><p>Renseigne ton solde depuis le tableau de bord pour commencer.</p></div>
                )}
            </div>
        )
    }

    if (portfolioScope === 'cash') {
        const total = MANUAL_CASH_ASSETS.reduce((sum, asset) => sum + (Number(cashData[asset.key]) || 0), 0)
        return (
            <div className="card positions-card">
                <div className="positions-header">
                    <div>
                        <h2 className="card-title">Livrets</h2>
                        <p className="card-subtitle">Soldes saisis manuellement, sans suivi de performance.</p>
                    </div>
                </div>
                <div className="manual-cash-position-summary">
                    {MANUAL_CASH_ASSETS.map((asset) => (
                        <div key={asset.key}><span>{asset.name}</span><strong>{formatCurrency(Number(cashData[asset.key]) || 0, 'EUR')}</strong></div>
                    ))}
                    <div className="manual-cash-position-total"><span>Total des livrets</span><strong>{formatCurrency(total, 'EUR')}</strong></div>
                    <p>Pour modifier ces montants, ouvre le tableau de bord des livrets.</p>
                </div>
            </div>
        )
    }

    return (
        <div className="card positions-card">
            <div className="positions-header">
                <div>
                    <h2 className="card-title">{portfolioScope === 'savings' ? 'Épargne salariale' : 'Positions ouvertes'}</h2>
                    <p className="card-subtitle">
                        {portfolioScope === 'savings'
                            ? 'Valeur globale et performance saisies depuis ton relevé.'
                            : 'Suivez en temps réel la valorisation, le PRU et les plus-values latentes de vos investissements.'}
                    </p>
                </div>

              
            </div>

            {/* Barre d'outils et recherche */}
            <div className="table-toolbar">
                <div className="search-bar">
                    <Search size={16} className="search-icon" />
                    <input
                        type="text"
                        placeholder="Rechercher par ticker ou nom..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                <select value={tagFilter} onChange={(e) => setTagFilter(e.target.value)} aria-label="Filtrer par étiquette">
                    <option value="">Toutes les étiquettes</option>
                    {tagCatalog.map((tag) => <option key={tag} value={tag}>{tag}</option>)}
                </select>
                <select value={sortField} onChange={(e) => setSortField(e.target.value)} aria-label="Trier les positions">
                    <option value="marketValue">Trier : valeur</option>
                    <option value="ticker">Trier : nom</option>
                    <option value="tags">Trier : étiquette</option>
                    <option value="unrealizedPnL">Trier : performance</option>
                </select>
            </div>

            {filteredPositions.length === 0 ? (
                <div className="empty-state">
                    {positions.length === 0 ? (
                        <>
                            <div className="empty-state-icon">💼</div>
                            <h3>Aucune position ouverte</h3>
                            {portfolioScope === 'savings' ? (
                                <p>Renseigne ton solde depuis le tableau de bord pour suivre ton épargne salariale.</p>
                            ) : <>
                                <p>Ajoutez votre première transaction pour voir apparaître vos lignes de portefeuille.</p>
                                <button
                                    type="button"
                                    className="btn-primary"
                                    style={{ marginTop: '1rem' }}
                                    onClick={() => onQuickAction && onQuickAction('BUY', {})}
                                >
                                    <PlusCircle size={16} />
                                    Ajouter un achat
                                </button>
                            </>}
                        </>
                    ) : (
                        <p>Aucune position ne correspond à votre recherche "{searchQuery}".</p>
                    )}
                </div>
            ) : (
                <div className="table-wrap">
                    <table className="modern-table">
                        <thead>
                            <tr>
                                <th onClick={() => handleSort('ticker')} className="sortable-th">
                                    <div className="th-content">
                                        Actif <ArrowUpDown size={12} />
                                    </div>
                                </th>
                                <th onClick={() => handleSort('quantity')} className="sortable-th text-right">
                                    <div className="th-content justify-end">
                                        Qté <ArrowUpDown size={12} />
                                    </div>
                                </th>
                                <th onClick={() => handleSort('averageCost')} className="sortable-th text-right">
                                    <div className="th-content justify-end">
                                        PRU <ArrowUpDown size={12} />
                                    </div>
                                </th>
                                <th onClick={() => handleSort('costBasis')} className="sortable-th text-right">
                                    <div className="th-content justify-end">
                                        Investi <ArrowUpDown size={12} />
                                    </div>
                                </th>
                                <th onClick={() => handleSort('currentPrice')} className="sortable-th text-right">
                                    <div className="th-content justify-end">
                                        Cours <ArrowUpDown size={12} />
                                    </div>
                                </th>
                                <th onClick={() => handleSort('marketValue')} className="sortable-th text-right">
                                    <div className="th-content justify-end">
                                        Valeur <ArrowUpDown size={12} />
                                    </div>
                                </th>
                                <th onClick={() => handleSort('unrealizedPnL')} className="sortable-th text-right">
                                    <div className="th-content justify-end">
                                        Gain / Perte <ArrowUpDown size={12} />
                                    </div>
                                </th>
                                <th onClick={() => handleSort('allocationWeight')} className="sortable-th text-right">
                                    <div className="th-content justify-end">
                                        Poids <ArrowUpDown size={12} />
                                    </div>
                                </th>
                                <th className="text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredPositions.map((pos) => {
                                const isPos = pos.unrealizedPnLNative >= 0
                                const isManualSavings = pos.isManualSavings || pos.ticker === MANUAL_SAVINGS_TICKER
                                const isManualCash = Boolean(pos.isManualCash)
                                const isManualPosition = isManualSavings || isManualCash
                                const hasManualPerformance = !isManualSavings || Boolean(pos.hasManualPerformance)
                                const portfolioType = assetMetadata[pos.ticker]?.portfolioType || (isCryptoTicker(pos.ticker, pos.name) ? 'crypto' : 'stocks')
                                const isCrypto = portfolioType === 'crypto'
                                return (
                                    <tr key={pos.ticker} className="table-row">
                                        <td>
                                            <div className="ticker-badge-box">
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                                    <span className="ticker-sym">{formatAssetName(pos.name, pos.ticker)}</span>
                                                    {isManualSavings && <span className="asset-tag-chip">Saisie manuelle</span>}
                                                    {isManualCash && <span className="asset-tag-chip">Livret</span>}
                                                    {pos.currency !== 'EUR' && (
                                                        <span className="badge badge-buy" style={{ fontSize: '0.65rem', padding: '0.1rem 0.35rem' }}>
                                                            {pos.currency}
                                                        </span>
                                                    )}
                                                </div>
                                                {!isManualPosition && <div className="asset-tag-chips">
                                                    {(Array.isArray(assetMetadata[pos.ticker]?.tags) ? assetMetadata[pos.ticker].tags : String(assetMetadata[pos.ticker]?.tags || '').split(',').map((tag) => tag.trim()).filter(Boolean)).map((tag) => (
                                                        <span className="asset-tag-chip" key={tag}>{tag}</span>
                                                    ))}
                                                </div>}
                                                {!isManualPosition && <details className="tag-picker"><summary>Gérer les étiquettes</summary>
                                                    {tagCatalog.map((tag) => {
                                                        const current = assetMetadata[pos.ticker]?.tags || []
                                                        const selected = Array.isArray(current) ? current : String(current).split(',').map((item) => item.trim())
                                                        return <label key={tag}><input type="checkbox" checked={selected.includes(tag)} onChange={(e) => onAssetMetadataChange?.(pos.ticker, { tags: e.target.checked ? [...selected, tag] : selected.filter((item) => item !== tag) })} />{tag}</label>
                                                    })}
                                                </details>}
                                                {!isManualPosition && <details className="asset-classification-editor">
                                                    <summary>{isCrypto ? 'Catégorie' : 'Secteur, pays et catégorie'}</summary>
                                                    <label>Type de portefeuille
                                                        <select value={assetMetadata[pos.ticker]?.portfolioType || (isCryptoTicker(pos.ticker, pos.name) ? 'crypto' : 'stocks')} onChange={(event) => onAssetMetadataChange?.(pos.ticker, { portfolioType: event.target.value })}>
                                                            <option value="stocks">Bourse</option>
                                                            <option value="crypto">Crypto</option>
                                                        </select>
                                                    </label>
                                                    {!isCrypto && <>
                                                        <label>Secteur
                                                            <input type="text" value={assetMetadata[pos.ticker]?.sector || ''} placeholder="Automatique si vide" onChange={(event) => onAssetMetadataChange?.(pos.ticker, { sector: event.target.value })} />
                                                        </label>
                                                        <label>Pays
                                                            <input type="text" value={assetMetadata[pos.ticker]?.country || ''} placeholder="Automatique si vide" onChange={(event) => onAssetMetadataChange?.(pos.ticker, { country: event.target.value })} />
                                                        </label>
                                                    </>}
                                                </details>}
                                            </div>
                                        </td>
                                        <td className="text-right font-mono font-medium">
                                            {isManualPosition ? '—' : formatQty(pos.quantity)}
                                        </td>
                                        <td className="text-right font-mono pru-cell" title={isManualPosition ? 'Montant suivi sans quantité ni PRU par part' : 'Prix de revient unitaire de la position'}>
                                            {isManualPosition ? '—' : formatCurrency(pos.averageCost, pos.currency)}
                                        </td>
                                        <td className="text-right font-mono text-secondary">
                                            {isManualCash || (isManualSavings && !hasManualPerformance) ? '—' : formatCurrency(pos.costBasisNative, pos.currency)}
                                        </td>
                                        <td className="text-right font-mono">
                                            {isManualPosition ? <span className="manual-position-note">{isManualCash ? 'Solde saisi' : 'Valeur saisie'}</span> : pos.currentPrice > 0 ? formatCurrency(pos.currentPrice, pos.currency) : '—'}
                                        </td>
                                        <td className="text-right font-mono font-bold">
                                            {formatCurrency(pos.marketValueNative, pos.currency)}
                                        </td>
                                        <td className="text-right">
                                            {isManualCash || (isManualSavings && !hasManualPerformance) ? <span className="manual-position-note">{isManualSavings ? 'Non renseignée' : '—'}</span> : <>
                                                <div className={`pnl-badge ${isPos ? 'pos' : 'neg'}`}>
                                                    {formatCurrency(pos.unrealizedPnLNative, pos.currency)}
                                                </div>
                                                <div className={`pnl-sub ${isPos ? 'pos' : 'neg'}`}>
                                                    {formatPercent(pos.unrealizedPctNative, true)}
                                                </div>
                                            </>}
                                        </td>
                                        <td className="text-right">
                                            <div className="weight-cell">
                                                <span className="weight-val">
                                                    {formatPercent(pos.allocationWeight)}
                                                </span>
                                                <div className="weight-bar-bg">
                                                    <div
                                                        className="weight-bar-fill"
                                                        style={{ width: `${Math.min(100, pos.allocationWeight)}%` }}
                                                    />
                                                </div>
                                            </div>
                                        </td>
                                        <td className="text-center">
                                            {isManualPosition ? <span className="manual-position-note">{isManualCash ? 'Modifiable dans Livret A & LEP' : 'Modifiable au tableau de bord'}</span> : <div className="action-btn-group">
                                                <button
                                                    type="button"
                                                    className="icon-action-btn buy"
                                                    title={`Acheter plus de ${pos.ticker}`}
                                                    onClick={() =>
                                                        onQuickAction &&
                                                        onQuickAction('BUY', {
                                                            ticker: pos.ticker,
                                                            name: pos.name,
                                                            currentPrice: pos.currentPrice,
                                                            currency: pos.currency,
                                                        })
                                                    }
                                                >
                                                    <PlusCircle size={15} />
                                                    <span>Achat</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    className="icon-action-btn sell"
                                                    title={`Vendre des parts de ${pos.ticker}`}
                                                    onClick={() =>
                                                        onQuickAction &&
                                                        onQuickAction('SELL', {
                                                            ticker: pos.ticker,
                                                            name: pos.name,
                                                            currentPrice: pos.currentPrice,
                                                            currency: pos.currency,
                                                            quantity: pos.quantity,
                                                        })
                                                    }
                                                >
                                                    <MinusCircle size={15} />
                                                    <span>Vente</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    className="icon-action-btn edit"
                                                    title={`Modifier la quantité et le PRU de ${pos.ticker}`}
                                                    onClick={() => handlePositionEdit(pos)}
                                                >
                                                    <Edit3 size={15} />
                                                    <span>Modifier</span>
                                                </button>
                                            </div>}
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {editingTicker && (
                <div className="modal-overlay" onClick={closePositionEditor}>
                    <div className="modal-box position-edit-modal" onClick={(event) => event.stopPropagation()}>
                        <div className="modal-header">
                            <Edit3 size={21} />
                            <h3>Modifier {editingTicker}</h3>
                        </div>
                        <p className="modal-body">Ajustez la quantité et le PRU affichés sans changer l’historique des opérations. La correction est recalculée depuis les opérations si celles-ci changent la quantité ou le PRU de référence.</p>
                        <form onSubmit={handlePositionDraftSave}>
                            <div className="position-edit-fields">
                                <label>
                                    Quantité détenue
                                    <input type="text" inputMode="decimal" autoComplete="off" required value={positionDraft?.quantity || ''} onChange={(event) => handlePositionDraftChange('quantity', sanitizeDecimalInput(event.target.value))} />
                                </label>
                                <label>
                                    PRU ({positions.find((position) => position.ticker === editingTicker)?.currency || 'EUR'})
                                    <input type="text" inputMode="decimal" autoComplete="off" required value={positionDraft?.averageCost || ''} onChange={(event) => handlePositionDraftChange('averageCost', sanitizeDecimalInput(event.target.value))} />
                                </label>
                            </div>
                            {positionDraftError && <p className="position-edit-error" role="alert">{positionDraftError}</p>}
                            <div className="modal-footer position-edit-footer">
                                {assetMetadata[editingTicker]?.positionOverride && <button type="button" className="btn-secondary" onClick={() => { onPositionOverrideClear?.(editingTicker); closePositionEditor() }}>Recalculer depuis les opérations</button>}
                                <button type="button" className="btn-secondary" onClick={closePositionEditor}>Annuler</button>
                                <button type="submit" className="btn-primary">Enregistrer</button>
                            </div>
                        </form>

                        <div className="position-operations-divider">
                            <h4>Opérations enregistrées</h4>
                            <p>Tu peux aussi modifier une opération précise.</p>
                        </div>
                        {transactionsToEdit.length ? (
                            <div className="position-edit-list">
                                {transactionsToEdit.map((transaction) => (
                                    <div className="position-edit-item" key={transaction.id}>
                                        <div>
                                            <strong>{transaction.type === 'BUY' ? 'Achat' : 'Vente'} · {formatDateFR(transaction.date)}</strong>
                                            <span>{formatQty(transaction.quantity)} part(s) à {formatCurrency(transaction.unitPrice, transaction.currency || 'EUR')}</span>
                                        </div>
                                        <button
                                            type="button"
                                            className="btn-secondary"
                                            onClick={() => {
                                                closePositionEditor()
                                                onEditTransaction?.(transaction)
                                            }}
                                        >
                                            <Edit3 size={14} /> Opération
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : <p className="modal-body">Aucune opération enregistrée.</p>}
                    </div>
                </div>
            )}
        </div>
    )
}
