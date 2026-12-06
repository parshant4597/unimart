import React, { useContext, useEffect, useMemo, useState } from 'react';
import { BsCopy, BsWallet2 } from 'react-icons/bs';
import { FiPlus, FiGift, FiSend } from 'react-icons/fi';
import Transaction from '../components/Wallet/Transaction';
import axios from 'axios';
import { UserDataContext } from '../context/UserContext';
import { loadUserFromServer } from '../utils/UpdateUser.js';
import ErrorPop from '../components/General/ErrorPop';
import Loading from '../components/General/Loading';
import EmptyState from '../components/UI/EmptyState';
import { ListSkeleton } from '../components/UI/Skeleton';
import useLiveRefresh from '../hooks/useLiveRefresh';
import { toast } from '../components/UI/toast';

const FILTERS = [['all', 'All'], ['in', 'Received'], ['out', 'Spent']];

const Wallet = () => {
    const { user, setUser } = useContext(UserDataContext);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
    const [error, setError] = useState('');
    const [amount, setAmount] = useState('');
    const [transactionType, setTransactionType] = useState('Test Points');
    const [txnUserId, setTxnUserId] = useState('');
    const [password, setPassword] = useState('');
    const [sending, setSending] = useState(false);
    const referalCode = user?.referalCode;

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(referalCode);
            toast.success('Invite code copied!');
        } catch {
            toast.error('Could not copy. Select the code and copy it by hand.');
        }
    };

    const handleTransfer = async (e) => {
        e.preventDefault();
        setError('');
        setSending(true);
        try {
            await axios.post(`${import.meta.env.VITE_USER_BASE_URL}/transfer-points`, {
                userSID: txnUserId,
                adminId: user?._id,
                amount,
                title: transactionType,
                password,
            });
            toast.success(`${amount} coins sent to SID ${txnUserId}`);
            setAmount('');
            setTxnUserId('');
            setPassword('');
            setTransactionType('Test Points');
            await loadUserFromServer(user?._id, setUser);
        } catch (err) {
            setError(err?.response?.data?.message || 'Something went wrong. Please try again.');
        } finally {
            setSending(false);
        }
    };

    const loadTransactions = () => {
        if (!user?._id) return;
        axios.get(`${import.meta.env.VITE_USER_BASE_URL}/transactions/${user?._id}`)
            .then((res) => setTransactions(res.data.transactions || []))
            .catch(() => { })
            .finally(() => setLoading(false));
    };
    useEffect(loadTransactions, [user?._id, user?.coins]); // refresh when the balance changes
    useLiveRefresh(loadTransactions);

    const rows = useMemo(() => {
        const list = transactions
            .map((t) => ({ ...t, value: (t?.coinsEarned || 0) - (t?.coinsSpent || 0) }))
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        if (filter === 'in') return list.filter((t) => t.value > 0);
        if (filter === 'out') return list.filter((t) => t.value <= 0);
        return list;
    }, [transactions, filter]);

    const earned = transactions.reduce((n, t) => n + (t?.coinsEarned || 0), 0);
    const spent = transactions.reduce((n, t) => n + (t?.coinsSpent || 0), 0);

    return (
        <div className="page">
            <h1 className="page-title mb-5">Wallet</h1>

            <div className="grid gap-6 lg:grid-cols-5 items-start">
                {/* Left column */}
                <div className="lg:col-span-2 space-y-5 lg:sticky lg:top-8">
                    {/* Balance card */}
                    <div className="relative overflow-hidden rounded-3xl p-6 text-white bg-gradient-to-br from-brand via-orange-500 to-amber-400 shadow-lift">
                        <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" />
                        <div className="absolute -right-4 bottom-[-50px] w-32 h-32 rounded-full bg-white/10" />
                        <div className="relative flex justify-between items-start">
                            <p className="font-semibold text-white/90">UniPoints balance</p>
                            <a href="https://forms.gle/XLwBBZ4aGMaQxNKL9" target="_blank" rel="noreferrer"
                                className="inline-flex items-center gap-1 text-sm bg-white/20 hover:bg-white/30 px-3 py-1 rounded-full transition-colors">
                                <FiPlus /> Add
                            </a>
                        </div>
                        <div className="relative mt-3 flex items-center gap-3">
                            <BsWallet2 size={28} className="text-yellow-200" />
                            <p className="text-5xl font-bold tabular-nums">{user?.coins ?? 0}<span className="text-2xl font-semibold ml-1">pts</span></p>
                        </div>
                        <div className="relative grid grid-cols-2 gap-3 mt-6 pt-4 border-t border-dashed border-white/40 text-sm">
                            <div><p className="text-white/70">Received</p><p className="font-semibold text-lg">+{earned}</p></div>
                            <div><p className="text-white/70">Spent</p><p className="font-semibold text-lg">−{spent}</p></div>
                        </div>
                        <p className="relative mt-4 text-xs text-white/80 truncate">{user?.name} · {user?.role}</p>
                    </div>

                    {user?.role === 'Student' && (
                        <div className="card p-5">
                            <div className="flex items-center gap-3 mb-3">
                                <span className="w-10 h-10 rounded-xl bg-brand-light text-brand flex items-center justify-center"><FiGift size={20} /></span>
                                <div>
                                    <p className="font-semibold">Invite friends, earn 20 pts each</p>
                                    <p className="text-xs text-gray-500">They get points too when they join.</p>
                                </div>
                            </div>
                            <button onClick={handleCopy} className="group w-full flex items-center justify-between gap-3 border-2 border-dashed border-gray-200 hover:border-brand rounded-xl px-4 py-3 transition-colors">
                                <span className="font-mono text-lg tracking-wider select-all">{referalCode || '—'}</span>
                                <span className="inline-flex items-center gap-2 text-brand font-semibold text-sm"><BsCopy className="group-active:scale-90 transition-transform" /> Copy</span>
                            </button>
                        </div>
                    )}

                    {user?.role === 'Admin' && (
                        <form onSubmit={handleTransfer} className="card p-5 space-y-3">
                            <h2 className="font-semibold text-lg flex items-center gap-2"><FiSend className="text-brand" /> Transfer coins</h2>
                            <input required value={txnUserId} onChange={(e) => setTxnUserId(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="Student SID" className="input" />
                            <input required min={1} value={amount} onChange={(e) => setAmount(e.target.value)} type="number" placeholder="Amount" className="input" />
                            <select value={transactionType} onChange={(e) => setTransactionType(e.target.value)} className="input">
                                <option value="Admin Transfer">Admin Transfer</option>
                                <option value="Test Points">Test Points</option>
                                <option value="Refund">Refund</option>
                            </select>
                            <input required value={password} onChange={(e) => setPassword(e.target.value)} type="password" autoComplete="current-password" placeholder="Your password (to confirm)" className="input" />
                            {error && <ErrorPop text={error} />}
                            <button type="submit" disabled={sending} className="btn-primary w-full">
                                {sending ? <Loading size="sm" light /> : <><BsWallet2 /> Send coins</>}
                            </button>
                        </form>
                    )}
                </div>

                {/* Right column: transactions */}
                <section className="lg:col-span-3">
                    <div className="flex items-center justify-between gap-3 mb-3">
                        <h2 className="font-bold text-lg">Transactions</h2>
                        <div className="inline-flex p-1 rounded-xl bg-gray-200/70 text-sm">
                            {FILTERS.map(([k, label]) => (
                                <button key={k} onClick={() => setFilter(k)}
                                    className={`px-3 py-1 rounded-lg font-medium transition-all ${filter === k ? 'bg-white shadow-card text-gray-900' : 'text-gray-500 hover:text-gray-800'}`}>
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>
                    {loading ? (
                        <ListSkeleton rows={5} />
                    ) : rows.length === 0 ? (
                        <div className="card"><EmptyState icon={BsWallet2} title="No transactions yet" text="Orders, deliveries and transfers will show up here." /></div>
                    ) : (
                        <div key={filter} className="card divide-y divide-gray-100 overflow-hidden">
                            {rows.map((t, i) => (
                                <Transaction key={t._id || i} title={t.title} date={t.createdAt} value={t.value}
                                    style={{ animationDelay: `${Math.min(i, 10) * 30}ms`, animationFillMode: 'both' }} />
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
};

export default Wallet;
