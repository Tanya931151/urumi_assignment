import { useState, useEffect } from 'react'
import axios from 'axios'
import './App.css'

interface Store {
  id: string;
  name: string;
  status: 'Ready' | 'Provisioning';
  url: string;
  type: 'WooCommerce' | 'Medusa';
  createdAt: string;
}

interface Event {
  type: string;
  reason: string;
  message: string;
  timestamp: string;
}

function App() {
  const [stores, setStores] = useState<Store[]>([])
  const [showModal, setShowModal] = useState(false)
  const [showEvents, setShowEvents] = useState(false)
  const [selectedStore, setSelectedStore] = useState<string | null>(null)
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(false)
  const [newStore, setNewStore] = useState({ name: '', type: 'WooCommerce' })

  const API_URL = 'http://localhost:3001/api'

  const fetchStores = async () => {
    try {
      const response = await axios.get(`${API_URL}/stores`)
      setStores(response.data)
    } catch (error) {
      console.error('Error fetching stores:', error)
    }
  }

  useEffect(() => {
    fetchStores()
    const interval = setInterval(fetchStores, 5000)
    return () => clearInterval(interval)
  }, [])

  const fetchEvents = async (id: string) => {
    setLoading(true)
    setSelectedStore(id)
    try {
      const response = await axios.get(`${API_URL}/stores/${id}/events`)
      setEvents(response.data)
      setShowEvents(true)
    } catch (error) {
      console.error('Error fetching events:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await axios.post(`${API_URL}/stores`, newStore)
      setShowModal(false)
      setNewStore({ name: '', type: 'WooCommerce' })
      fetchStores()
    } catch (error) {
      console.error('Error creating store:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this store?')) return
    try {
      await axios.delete(`${API_URL}/stores/${id}`)
      fetchStores()
    } catch (error) {
      console.error('Error deleting store:', error)
    }
  }

  return (
    <div className="store-list-container">
      <header className="header">
        <h1>Urumi Platform</h1>
        <button className="btn-primary" onClick={() => setShowModal(true)}>
          + Create New Store
        </button>
      </header>

      <div className="grid">
        {stores.map(store => (
          <div key={store.id} className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <span className={`badge ${store.status === 'Ready' ? 'badge-success' : 'badge-pending'}`}>
                {store.status}
              </span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{store.type}</span>
            </div>
            <h3 style={{ margin: '0 0 0.5rem 0' }}>{store.name}</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              ID: {store.id}
            </p>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <a
                href={store.url}
                className="btn-primary"
                style={{ textDecoration: 'none', flex: 1, textAlign: 'center', opacity: store.status === 'Ready' ? 1 : 0.5, pointerEvents: store.status === 'Ready' ? 'auto' : 'none' }}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open Store
              </a>
              <button
                onClick={() => handleDelete(store.id)}
                className="btn-primary"
                style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#f87171' }}
              >
                Delete
              </button>
            </div>
            <button
              onClick={() => fetchEvents(store.id)}
              className="btn-primary"
              style={{ width: '100%', marginTop: '1rem', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid var(--glass-border)' }}
            >
              View Activity Log
            </button>
          </div>
        ))}

        {stores.length === 0 && (
          <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
            No stores found. Get started by creating your first store!
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2 style={{ marginTop: 0 }}>Create New Store</h2>
            <form onSubmit={handleCreate}>
              <label>Store Name</label>
              <input
                type="text"
                placeholder="My Awesome Store"
                required
                value={newStore.name}
                onChange={e => setNewStore({ ...newStore, name: e.target.value })}
              />

              <label>Platform Type</label>
              <select
                value={newStore.type}
                onChange={e => setNewStore({ ...newStore, type: e.target.value })}
              >
                <option value="WooCommerce">WooCommerce</option>
                <option value="Medusa">MedusaJS</option>
              </select>

              <div style={{ display: 'flex', gap: '1rem' }}>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ flex: 1 }}
                  disabled={loading}
                >
                  {loading ? 'Provisioning...' : 'Provision Store'}
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ background: 'transparent', border: '1px solid var(--glass-border)' }}
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEvents && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ margin: 0 }}>Activity Log: {selectedStore}</h2>
              <button
                className="btn-primary"
                style={{ background: 'transparent', padding: '0.5rem' }}
                onClick={() => setShowEvents(false)}
              >
                ✕
              </button>
            </div>
            <div style={{ maxHeight: '400px', overflowY: 'auto', paddingRight: '0.5rem' }}>
              {events.length === 0 ? (
                <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No recent events found.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {events.map((event, i) => (
                    <div key={i} style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.03)', borderRadius: '0.5rem', borderLeft: `4px solid ${event.type === 'Normal' ? 'var(--success)' : '#ef4444'}` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                        <span>{event.reason}</span>
                        <span>{new Date(event.timestamp).toLocaleTimeString()}</span>
                      </div>
                      <p style={{ margin: 0, fontSize: '0.9rem' }}>{event.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
