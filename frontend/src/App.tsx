import { useEffect, useState } from 'react'
import axios from 'axios'
import './App.css'

interface Payment {
  id: string
  amount: number
  description: string
  status: string
  created_at: string
}

function App() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [health, setHealth] = useState<string>('')

  const apiBase = 'http://localhost:3000/api'

  useEffect(() => {
    checkHealth()
    loadPayments()
  }, [])

  const checkHealth = async () => {
    try {
      const res = await axios.get(`${apiBase}/health`)
      setHealth(res.data.status)
    } catch (err) {
      setHealth('offline')
    }
  }

  const loadPayments = async () => {
    try {
      const res = await axios.get(`${apiBase}/payments`)
      setPayments(res.data)
    } catch (err) {
      console.error('Failed to load payments:', err)
    }
  }

  const createPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!amount || !description) return

    setLoading(true)
    try {
      const res = await axios.post(`${apiBase}/payments`, {
        amount: parseInt(amount),
        description,
      })
      setPayments([...payments, res.data])
      setAmount('')
      setDescription('')
    } catch (err) {
      console.error('Failed to create payment:', err)
    }
    setLoading(false)
  }

  return (
    <div className="app">
      <header>
        <h1>💳 x402 Payment App</h1>
        <span className={`status ${health === 'healthy' ? 'online' : 'offline'}`}>
          {health === 'healthy' ? '🟢 Online' : '🔴 Offline'}
        </span>
      </header>

      <main>
        <section className="create-payment">
          <h2>Create Payment</h2>
          <form onSubmit={createPayment}>
            <div className="form-group">
              <label htmlFor="amount">Amount (cents)</label>
              <input
                id="amount"
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="1000"
                disabled={loading}
              />
            </div>
            <div className="form-group">
              <label htmlFor="description">Description</label>
              <input
                id="description"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Payment description"
                disabled={loading}
              />
            </div>
            <button type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create Payment'}
            </button>
          </form>
        </section>

        <section className="payments-list">
          <h2>Payments ({payments.length})</h2>
          {payments.length === 0 ? (
            <p>No payments yet</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Amount</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>{p.id.substring(0, 8)}...</td>
                    <td>${(p.amount / 100).toFixed(2)}</td>
                    <td>{p.description}</td>
                    <td>
                      <span className={`status-badge ${p.status}`}>{p.status}</span>
                    </td>
                    <td>{new Date(p.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </main>
    </div>
  )
}

export default App
