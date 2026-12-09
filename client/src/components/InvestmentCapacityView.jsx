import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDownToLine, CirclePlus, Pencil, Trash2, WalletCards } from 'lucide-react'
import { formatCurrency } from '../lib/portfolio'

function currentMonth() {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

function monthLabel(value) {
    const [year, month] = String(value || '').split('-').map(Number)
    if (!year || !month) return value
    const label = new Date(year, month - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    return label.charAt(0).toUpperCase() + label.slice(1)
}

function amountValue(value) {
    const amount = Number(value)
    return Number.isFinite(amount) && amount >= 0 ? amount : 0
}

export default function InvestmentCapacityView({ entries = [], onChange }) {
    const [month, setMonth] = useState(currentMonth)
    const [savedAmount, setSavedAmount] = useState('')
    const [investedAmount, setInvestedAmount] = useState('')
    const [formDirty, setFormDirty] = useState(false)
    const [editingMonth, setEditingMonth] = useState(null)
    const [error, setError] = useState('')
    const formCardRef = useRef(null)

    const monthlyEntries = useMemo(() => (Array.isArray(entries) ? entries : [])
        .filter((entry) => /^\d{4}-\d{2}$/.test(entry?.month || ''))
        .map((entry) => ({
            month: entry.month,
            savedAmount: amountValue(entry.savedAmount),
            investedAmount: amountValue(entry.investedAmount),
        }))
        .sort((a, b) => a.month.localeCompare(b.month)), [entries])

    const totals = useMemo(() => monthlyEntries.reduce((result, entry) => ({
        saved: result.saved + entry.savedAmount,
        invested: result.invested + entry.investedAmount,
    }), { saved: 0, invested: 0 }), [monthlyEntries])

    const history = useMemo(() => {
        let balance = 0
        return monthlyEntries.map((entry) => {
            balance += entry.savedAmount - entry.investedAmount
            return { ...entry, balance }
        }).reverse()
    }, [monthlyEntries])

    useEffect(() => {
        if (formDirty) return
        const existing = monthlyEntries.find((entry) => entry.month === month)
        setSavedAmount(existing ? String(existing.savedAmount) : '')
        setInvestedAmount(existing ? String(existing.investedAmount) : '')
    }, [formDirty, month, monthlyEntries])

    function handleMonthChange(value) {
        setMonth(value)
        setFormDirty(false)
        setEditingMonth(null)
        setError('')
    }

    function handleSubmit(event) {
        event.preventDefault()
        const saved = savedAmount === '' ? 0 : Number(savedAmount)
        const invested = investedAmount === '' ? 0 : Number(investedAmount)
        if (!month || !Number.isFinite(saved) || !Number.isFinite(invested) || saved < 0 || invested < 0) {
            setError('Saisis un montant valide, égal ou supérieur à zéro.')
            return
        }

        const nextEntries = monthlyEntries.filter((entry) => entry.month !== month)
        nextEntries.push({ month, savedAmount: saved, investedAmount: invested })
        onChange(nextEntries)
        setFormDirty(false)
        setEditingMonth(null)
        setError('')
    }

    function handleEdit(entry) {
        setMonth(entry.month)
        setSavedAmount(String(entry.savedAmount))
        setInvestedAmount(String(entry.investedAmount))
        setFormDirty(true)
        setEditingMonth(entry.month)
        setError('')
        window.requestAnimationFrame(() => formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
    }

    function handleDelete(targetMonth) {
        onChange(monthlyEntries.filter((entry) => entry.month !== targetMonth))
        if (month === targetMonth) {
            setSavedAmount('')
            setInvestedAmount('')
            setFormDirty(false)
            setEditingMonth(null)
        }
    }

    const monthExists = monthlyEntries.some((entry) => entry.month === month)

    return (
        <div className="investment-capacity-view">
            <section className="card investment-capacity-intro">
                <div className="investment-capacity-heading">
                    <span className="investment-capacity-icon"><WalletCards size={21} /></span>
                    <div>
                        <h2 className="card-title">Capacité d’investissement</h2>
                        <p className="card-subtitle">Suis l’épargne que tu peux consacrer à tes futurs investissements.</p>
                    </div>
                </div>
                <p className="investment-capacity-note">
                    Chaque mois, note ce que tu as mis de côté et combien tu as réellement investi. Le solde restant se reporte automatiquement. Ce suivi reste séparé des positions et des transactions du portefeuille.
                </p>
            </section>

            <section className="investment-capacity-summary" aria-label="Résumé de la capacité d’investissement">
                <article className="investment-capacity-balance">
                    <span>Disponible à investir</span>
                    <strong>{formatCurrency(totals.saved - totals.invested)}</strong>
                    <small>Épargne ajoutée moins montants investis</small>
                </article>
                <article>
                    <span>Épargne ajoutée</span>
                    <strong>{formatCurrency(totals.saved)}</strong>
                </article>
                <article>
                    <span>Investi au total</span>
                    <strong>{formatCurrency(totals.invested)}</strong>
                </article>
            </section>

            <section ref={formCardRef} className="card investment-capacity-form-card">
                <div className="card-header-flex">
                    <div>
                        <h2 className="card-title">{editingMonth === month ? `Modifier · ${monthLabel(month)}` : monthExists ? `Mois déjà saisi · ${monthLabel(month)}` : 'Ajouter un mois'}</h2>
                        <p className="card-subtitle">L’épargne ajoutée ce mois augmente le solde disponible pour la suite.</p>
                    </div>
                </div>
                <form className="investment-capacity-form" onSubmit={handleSubmit}>
                    <label>
                        <span>Mois suivi</span>
                        <input type="month" required value={month} onChange={(event) => handleMonthChange(event.target.value)} />
                    </label>
                    <label>
                        <span>Épargne ajoutée à la capacité (€)</span>
                        <input type="number" min="0" step="0.01" inputMode="decimal" value={savedAmount} onChange={(event) => { setSavedAmount(event.target.value); setFormDirty(true) }} placeholder="Ex. 400" />
                    </label>
                    <label>
                        <span>Montant investi ce mois (€)</span>
                        <input type="number" min="0" step="0.01" inputMode="decimal" value={investedAmount} onChange={(event) => { setInvestedAmount(event.target.value); setFormDirty(true) }} placeholder="Ex. 250" />
                    </label>
                    <div className="investment-capacity-form-actions">
                        {error && <p className="investment-capacity-error" role="alert">{error}</p>}
                        <button type="submit" className="btn-primary"><CirclePlus size={16} />{editingMonth === month ? 'Enregistrer les modifications' : monthExists ? 'Mettre à jour le mois' : 'Ajouter le mois'}</button>
                    </div>
                </form>
            </section>

            <section className="card investment-capacity-history-card">
                <div className="card-header-flex">
                    <div>
                        <h2 className="card-title">Suivi mensuel</h2>
                        <p className="card-subtitle">Le solde affiché après chaque mois inclut les reports précédents.</p>
                    </div>
                </div>
                {history.length ? (
                    <div className="table-wrap investment-capacity-table-wrap">
                        <table className="modern-table investment-capacity-table">
                            <thead>
                                <tr>
                                    <th>Mois</th>
                                    <th className="text-right">Épargne ajoutée</th>
                                    <th className="text-right">Investi</th>
                                    <th className="text-right">Disponible après le mois</th>
                                    <th scope="col" aria-label="Actions" />
                                </tr>
                            </thead>
                            <tbody>
                                {history.map((entry) => (
                                    <tr key={entry.month}>
                                        <td className="investment-capacity-month">{monthLabel(entry.month)}</td>
                                        <td className="text-right">{formatCurrency(entry.savedAmount)}</td>
                                        <td className="text-right">{formatCurrency(entry.investedAmount)}</td>
                                        <td className={`text-right investment-capacity-running-total ${entry.balance < 0 ? 'negative' : ''}`}>{formatCurrency(entry.balance)}</td>
                                        <td>
                                            <div className="action-btn-group investment-capacity-actions">
                                                <button type="button" className="icon-action-btn edit" aria-label={`Modifier ${monthLabel(entry.month)}`} title="Modifier" onClick={() => handleEdit(entry)}><Pencil size={14} /></button>
                                                <button type="button" className="icon-action-btn sell" aria-label={`Supprimer ${monthLabel(entry.month)}`} title="Supprimer" onClick={() => handleDelete(entry.month)}><Trash2 size={14} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="empty-state investment-capacity-empty">
                        <ArrowDownToLine size={25} className="investment-capacity-empty-icon" />
                        <h3>Aucun mois suivi pour le moment</h3>
                        <p>Commence par noter l’épargne que tu souhaites garder disponible pour investir.</p>
                    </div>
                )}
            </section>
        </div>
    )
}
