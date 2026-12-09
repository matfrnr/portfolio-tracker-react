import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDownToLine, CirclePlus, Pencil, Trash2, WalletCards } from 'lucide-react'
import { formatCurrency } from '../lib/portfolio'

function currentMonth() {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

function previousMonth(value) {
    const [year, month] = String(value || '').split('-').map(Number)
    if (!year || !month) return ''
    const previous = new Date(year, month - 2, 1)
    return `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, '0')}`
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
    const [incomeAmount, setIncomeAmount] = useState('')
    const [expensesAmount, setExpensesAmount] = useState('')
    const [investedAmount, setInvestedAmount] = useState('')
    const [formDirty, setFormDirty] = useState(false)
    const [editingMonth, setEditingMonth] = useState(null)
    const [error, setError] = useState('')
    const formCardRef = useRef(null)

    const monthlyEntries = useMemo(() => (Array.isArray(entries) ? entries : [])
        .filter((entry) => /^\d{4}-\d{2}$/.test(entry?.month || ''))
        .map((entry) => ({
            month: entry.month,
            incomeAmount: amountValue(entry.incomeAmount),
            expensesAmount: amountValue(entry.expensesAmount),
            investedAmount: amountValue(entry.investedAmount),
        }))
        .sort((a, b) => a.month.localeCompare(b.month)), [entries])

    const totals = useMemo(() => monthlyEntries.reduce((result, entry) => ({
        income: result.income + entry.incomeAmount,
        expenses: result.expenses + entry.expensesAmount,
        invested: result.invested + entry.investedAmount,
    }), { income: 0, expenses: 0, invested: 0 }), [monthlyEntries])

    const history = useMemo(() => {
        let balance = 0
        return monthlyEntries.map((entry) => {
            balance += entry.incomeAmount - entry.expensesAmount - entry.investedAmount
            return { ...entry, balance }
        }).reverse()
    }, [monthlyEntries])
    const previousMonthEntry = monthlyEntries.find((entry) => entry.month === previousMonth(month))
    const previousMonthName = monthLabel(previousMonth(month))
    const previousMonthBalance = previousMonthEntry
        ? previousMonthEntry.incomeAmount - (previousMonthEntry.expensesAmount + previousMonthEntry.investedAmount)
        : null

    useEffect(() => {
        if (formDirty) return
        const existing = monthlyEntries.find((entry) => entry.month === month)
        setIncomeAmount(existing ? String(existing.incomeAmount) : '')
        setExpensesAmount(existing ? String(existing.expensesAmount) : '')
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
        const income = incomeAmount === '' ? 0 : Number(incomeAmount)
        const expenses = expensesAmount === '' ? 0 : Number(expensesAmount)
        const invested = investedAmount === '' ? 0 : Number(investedAmount)
        if (!month || !Number.isFinite(income) || !Number.isFinite(expenses) || !Number.isFinite(invested) || income < 0 || expenses < 0 || invested < 0) {
            setError('Saisis un montant valide, égal ou supérieur à zéro.')
            return
        }

        const nextEntries = monthlyEntries.filter((entry) => entry.month !== month)
        nextEntries.push({ month, incomeAmount: income, expensesAmount: expenses, investedAmount: invested })
        onChange(nextEntries)
        setFormDirty(false)
        setEditingMonth(null)
        setError('')
    }

    function handleEdit(entry) {
        setMonth(entry.month)
        setIncomeAmount(String(entry.incomeAmount))
        setExpensesAmount(String(entry.expensesAmount))
        setInvestedAmount(String(entry.investedAmount))
        setFormDirty(true)
        setEditingMonth(entry.month)
        setError('')
        window.requestAnimationFrame(() => formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
    }

    function handleDelete(targetMonth) {
        onChange(monthlyEntries.filter((entry) => entry.month !== targetMonth))
        if (month === targetMonth) {
            setIncomeAmount('')
            setExpensesAmount('')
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
                    Saisis les revenus, les dépenses et les montants réellement investis chaque mois. Le solde part de zéro au premier mois saisi; ajoute les mois précédents si tu veux inclure leur report. Ce suivi reste séparé des positions et des transactions du portefeuille.
                </p>
            </section>

            <section className="investment-capacity-summary" aria-label="Résumé de la capacité d’investissement">
                <article className="investment-capacity-balance">
                    <span>Disponible à investir</span>
                    <strong>{formatCurrency(totals.income - totals.expenses - totals.invested)}</strong>
                    <small>Revenus − dépenses − investissements</small>
                </article>
                <article>
                    <span>Revenus cumulés</span>
                    <strong>{formatCurrency(totals.income)}</strong>
                </article>
                <article>
                    <span>Dépenses cumulées</span>
                    <strong>{formatCurrency(totals.expenses)}</strong>
                </article>
                <article>
                    <span>Investi au total</span>
                    <strong>{formatCurrency(totals.invested)}</strong>
                </article>
            </section>

            <section className="card investment-capacity-previous-month" aria-label="Solde du mois précédent">
                <div>
                    <h2 className="card-title">Solde {previousMonthName}</h2>
                </div>
                <strong className={previousMonthBalance === null ? '' : previousMonthBalance > 0 ? 'positive' : 'negative'}>
                    {previousMonthBalance === null ? '—' : formatCurrency(previousMonthBalance)}
                </strong>
            </section>

            <section ref={formCardRef} className="card investment-capacity-form-card">
                <div className="card-header-flex">
                    <div>
                        <h2 className="card-title">{editingMonth === month ? `Modifier · ${monthLabel(month)}` : monthExists ? `Mois déjà saisi · ${monthLabel(month)}` : 'Ajouter un mois'}</h2>
                        <p className="card-subtitle">Solde reporté + revenus − dépenses − investissements = disponible à la fin du mois.</p>
                    </div>
                </div>
                <form className="investment-capacity-form" onSubmit={handleSubmit}>
                    <label>
                        <span>Mois suivi</span>
                        <input type="month" required value={month} onChange={(event) => handleMonthChange(event.target.value)} />
                    </label>
                    <label>
                        <span>Revenus du mois (€)</span>
                        <input type="number" min="0" step="0.01" inputMode="decimal" value={incomeAmount} onChange={(event) => { setIncomeAmount(event.target.value); setFormDirty(true) }} placeholder="Ex. 2 000" />
                    </label>
                    <label>
                        <span>Dépenses du mois (€)</span>
                        <input type="number" min="0" step="0.01" inputMode="decimal" value={expensesAmount} onChange={(event) => { setExpensesAmount(event.target.value); setFormDirty(true) }} placeholder="Ex. 1 260" />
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
                                    <th className="text-right">Revenus</th>
                                    <th className="text-right">Dépenses</th>
                                    <th className="text-right">Investi</th>
                                    <th className="text-right">Disponible après le mois</th>
                                    <th scope="col" aria-label="Actions" />
                                </tr>
                            </thead>
                            <tbody>
                                {history.map((entry) => (
                                    <tr key={entry.month}>
                                        <td className="investment-capacity-month">{monthLabel(entry.month)}</td>
                                        <td className="text-right">{formatCurrency(entry.incomeAmount)}</td>
                                        <td className="text-right">{formatCurrency(entry.expensesAmount)}</td>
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
                        <p>Saisis les revenus et les dépenses de ton premier mois suivi pour calculer le disponible.</p>
                    </div>
                )}
            </section>
        </div>
    )
}
