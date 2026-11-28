import { useEffect, useState } from 'react'
import './App.css'

type Task = {
  id: number
  title: string
  done: boolean
}

type Expense = {
  id: number
  title: string
  amount: number
}

type ShoppingItem = {
  id: number
  title: string
  done: boolean
}

type Reminder = {
  id: number
  title: string
  dateTime: string
  done?: boolean
  notified?: boolean
}

function App() {
  const [task, setTask] = useState('')
  const [reminderName, setReminderName] = useState('')
  const [reminderTime, setReminderTime] = useState('')
  const [reminders, setReminders] = useState<Reminder[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('sandip-ai-reminders') || '[]')
    } catch {
      return []
    }
  })
  const [shoppingName, setShoppingName] = useState('')
  const [shoppingItems, setShoppingItems] = useState<ShoppingItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('sandip-ai-shopping') || '[]')
    } catch {
      return []
    }
  })
  const [expenseName, setExpenseName] = useState('')
  const [expenseAmount, setExpenseAmount] = useState('')
  const [expenses, setExpenses] = useState<Expense[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('sandip-ai-expenses') || '[]')
    } catch {
      return []
    }
  })
  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('sandip-ai-tasks') || '[]')
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem('sandip-ai-tasks', JSON.stringify(tasks))
  }, [tasks])

  useEffect(() => {
    localStorage.setItem('sandip-ai-shopping', JSON.stringify(shoppingItems))
  }, [shoppingItems])

  useEffect(() => {
    localStorage.setItem('sandip-ai-reminders', JSON.stringify(reminders))
  }, [reminders])

  useEffect(() => {
    localStorage.setItem('sandip-ai-expenses', JSON.stringify(expenses))
  }, [expenses])

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
  }, [])

  const exportBackup = () => {
    const backup = {
      app: 'SANDIP AI',
      version: 1,
      createdAt: new Date().toISOString(),
      tasks: JSON.parse(localStorage.getItem('sandip-ai-tasks') || '[]'),
      expenses: JSON.parse(localStorage.getItem('sandip-ai-expenses') || '[]'),
      shopping: JSON.parse(localStorage.getItem('sandip-ai-shopping') || '[]'),
      reminders: JSON.parse(localStorage.getItem('sandip-ai-reminders') || '[]')
    }
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json'
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `sandip-ai-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const importBackup = async (file: File) => {
    try {
      const data = JSON.parse(await file.text())
      if (
        data.app !== 'SANDIP AI' ||
        data.version !== 1 ||
        !Array.isArray(data.tasks) ||
        !Array.isArray(data.expenses) ||
        !Array.isArray(data.shopping) ||
        !Array.isArray(data.reminders)
      ) {
        alert('Invalid SANDIP AI backup file')
        return
      }
      if (!confirm('Restore backup? Current app data will be replaced.')) return
      setTasks(data.tasks)
      setExpenses(data.expenses)
      setShoppingItems(data.shopping)
      setReminders(data.reminders)
      alert('Backup restored successfully!')
    } catch {
      alert('Could not read backup file')
    }
  }

  // notification engine v1
  const [notificationStatus, setNotificationStatus] = useState(
    () => typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
  )

  const enableNotifications = async () => {
    if (!('Notification' in window)) {
      setNotificationStatus('unsupported')
      return
    }
    await navigator.serviceWorker.register('/sw.js')
    const permission = await Notification.requestPermission()
    setNotificationStatus(permission)
  }

  useEffect(() => {
    if (notificationStatus !== 'granted') return

    const checkReminders = async () => {
      const now = Date.now()
      const due = reminders.filter(item =>
        !item.done &&
        !item.notified &&
        new Date(item.dateTime).getTime() <= now
      )

      if (!due.length) return

      const registration = await navigator.serviceWorker.ready
      for (const item of due) {
        await registration.showNotification('SANDIP AI Reminder', {
          body: item.title,
          tag: `sandip-reminder-${item.id}`
        })
      }

      setReminders(prev => prev.map(item =>
        due.some(reminder => reminder.id === item.id)
          ? { ...item, notified: true }
          : item
      ))
    }

    checkReminders()
    const timer = window.setInterval(checkReminders, 15000)
    return () => window.clearInterval(timer)
  }, [reminders, notificationStatus])

  const addShoppingItem = () => {
    if (!shoppingName.trim()) return
    setShoppingItems(prev => [
      ...prev,
      { id: Date.now(), title: shoppingName.trim(), done: false },
    ])
    setShoppingName('')
  }

  const toggleShoppingItem = (id: number) => {
    setShoppingItems(prev => prev.map(item =>
      item.id === id ? { ...item, done: !item.done } : item
    ))
  }

  const deleteShoppingItem = (id: number) => {
    setShoppingItems(prev => prev.filter(item => item.id !== id))
  }

  const addTask = () => {
    if (!task.trim()) return

    setTasks([
      ...tasks,
      { id: Date.now(), title: task.trim(), done: false },
    ])
    setTask('')
  }

  const toggleTask = (id: number) => {
    setTasks(tasks.map(item =>
      item.id === id ? { ...item, done: !item.done } : item
    ))
  }

  const deleteTask = (id: number) => {
    setTasks(prev => prev.filter(item => item.id !== id))
  }

  const addExpense = () => {
    const amount = Number(expenseAmount)
    if (!expenseName.trim() || !Number.isFinite(amount) || amount <= 0) return

    setExpenses([
      ...expenses,
      { id: Date.now(), title: expenseName.trim(), amount },
    ])
    setExpenseName('')
    setExpenseAmount('')
  }

  const deleteExpense = (id: number) => {
    setExpenses(prev => prev.filter(item => item.id !== id))
  }

  const addReminder = () => {
    if (!reminderName.trim() || !reminderTime) return
    setReminders(prev => [
      ...prev,
      { id: Date.now(), title: reminderName.trim(), dateTime: reminderTime },
    ])
    setReminderName('')
    setReminderTime('')
  }

  const toggleReminder = (id: number) => {
    setReminders(prev => prev.map(item =>
      item.id === id ? { ...item, done: !item.done } : item
    ))
  }

  const deleteReminder = (id: number) => {
    setReminders(prev => prev.filter(item => item.id !== id))
  }

  const totalExpenses = expenses.reduce((sum, item) => sum + item.amount, 0)

  return (
    <main className="app">
      <header className="topbar">
        <div className="brand">
          <div className="logo">S</div>
          <div>
            <h1>SANDIP AI</h1>
            <p>Your daily life assistant</p>
          </div>
        </div>
        <div className="profile">S</div>
      </header>

      <section className="welcome">
        <p className="eyebrow">YOUR PERSONAL ASSISTANT</p>
        <h2>Good day! 👋</h2>
        <p>Cholo, ajker din-ta productive kori.</p>
      </section>

      <section className="summary">
        <div className="summary-card">
          <span>Today's Tasks</span>
          <strong>{tasks.filter(t => !t.done).length}</strong>
          <small>Remaining</small>
        </div>
        <div className="summary-card">
          <span>Completed</span>
          <strong>{tasks.filter(t => t.done).length}</strong>
          <small>Great work!</small>
        </div>
      </section>

      <section className="backup-panel">
        <div className="backup-heading">
          <div>
            <h3>Backup & Restore</h3>
            <p>Keep your personal data safe</p>
          </div>
          <span className="backup-icon">↗</span>
        </div>
        <div className="backup-actions">
          <button type="button" onClick={exportBackup}>
            Export Backup
          </button>
          <label className="restore-button">
            Restore Backup
            <input
              type="file"
              accept=".json,application/json"
              onChange={e => {
                const file = e.target.files?.[0]
                if (file) void importBackup(file)
                e.currentTarget.value = ''
              }}
            />
          </label>
        </div>
        <small>Backup file will be saved to your device</small>
      </section>

      <section className="task-section">
        <div className="section-heading">
          <h3>My Tasks</h3>
          <span>{tasks.length} total</span>
        </div>

        <div className="task-input">
          <input
            value={task}
            onChange={e => setTask(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addTask()}
            placeholder="Ajker kaj likho..."
          />
          <button onClick={addTask}>+</button>
        </div>

        <div className="task-list">
          {tasks.length === 0 ? (
            <div className="empty">
              <span>📝</span>
              <p>Ajker kono task nei.</p>
              <small>Upore tomar prothom kaj-ta add koro.</small>
            </div>
          ) : (
            tasks.map(item => (
              <div className="task-row" key={item.id}>
                <button
                  className={`task-item ${item.done ? 'completed' : ''}`}
                  onClick={() => toggleTask(item.id)}
                >
                  <span className="check">{item.done ? '✓' : ''}</span>
                  <span>{item.title}</span>
                </button>
                <button className="task-delete" onClick={() => deleteTask(item.id)}>×</button>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="expense-section">
        <div className="section-heading">
          <h3>Expense Tracker</h3>
          <span>₹{totalExpenses.toFixed(2)}</span>
        </div>

        <div className="expense-form">
          <input
            value={expenseName}
            onChange={e => setExpenseName(e.target.value)}
            placeholder="Expense name..."
          />
          <input
            type="number"
            min="1"
            value={expenseAmount}
            onChange={e => setExpenseAmount(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addExpense()}
            placeholder="₹ Amount"
          />
          <button onClick={addExpense}>Add</button>
        </div>

        <div className="expense-list">
          {expenses.length === 0 ? (
            <p className="empty">No expenses added yet.</p>
          ) : (
            expenses.map(item => (
              <div className="expense-item" key={item.id}>
                <span>{item.title}</span>
                <strong>₹{item.amount.toFixed(2)}</strong>
                <button className="expense-delete" onClick={() => deleteExpense(item.id)}>×</button>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="shopping-section">
        <div className="section-heading">
          <h3>Shopping List</h3>
          <span>
            {shoppingItems.filter(item => !item.done).length} left · {shoppingItems.filter(item => item.done).length} completed
          </span>
        </div>
        <div className="task-input">
          <input
            value={shoppingName}
            onChange={e => setShoppingName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addShoppingItem()}
            placeholder="Ki kinbi likho..."
          />
          <button onClick={addShoppingItem}>+</button>
        </div>
        <div className="task-list">
          {shoppingItems.map(item => (
            <div className="task-row" key={item.id}>
              <button
                className={`task-item ${item.done ? 'completed' : ''}`}
                onClick={() => toggleShoppingItem(item.id)}
              >
                <span className="check">{item.done ? '✓' : ''}</span>
                <span>{item.title}</span>
              </button>
              <button
                className="task-delete"
                onClick={() => deleteShoppingItem(item.id)}
              >×</button>
            </div>
          ))}
        </div>
      </section>

      <section className="reminder-section">
        <div className="section-heading">
          <h3>Reminders</h3>
          <span>{reminders.filter(item => !item.done).length} pending</span>
        </div>

        <div className="reminder-panel">
          <div className="notification-control">
            <div>
              <strong>Reminder Alerts</strong>
              <small>
                {notificationStatus === 'granted'
                  ? 'Notifications are enabled'
                  : notificationStatus === 'denied'
                  ? 'Blocked in browser settings'
                  : notificationStatus === 'unsupported'
                  ? 'Notifications not supported'
                  : 'Get notified when reminders are due'}
              </small>
            </div>
            {notificationStatus !== 'granted' &&
             notificationStatus !== 'unsupported' &&
             notificationStatus !== 'denied' && (
              <button type="button" onClick={enableNotifications}>
                Enable
              </button>
            )}
          </div>

          <form
            className="reminder-form"
            onSubmit={e => {
              e.preventDefault()
              addReminder()
            }}
          >
            <input
              value={reminderName}
              onChange={e => setReminderName(e.target.value)}
              placeholder="What do you need to remember?"
              maxLength={100}
              required
            />
            <input
              type="datetime-local"
              value={reminderTime}
              onChange={e => setReminderTime(e.target.value)}
              required
            />
            <button type="submit">+ Add Reminder</button>
          </form>

          <div className="reminder-list">
            {reminders.length === 0 ? (
              <div className="reminder-empty">
                <strong>No reminders yet</strong>
                <p>Add your first reminder above.</p>
              </div>
            ) : (
              reminders.map(item => {
                const overdue =
                  !item.done && new Date(item.dateTime).getTime() < Date.now()

                return (
                  <div
                    className={`reminder-card ${item.done ? 'reminder-done' : ''}`}
                    key={item.id}
                  >
                    <div className="reminder-card-content">
                      <strong>{item.title}</strong>
                      <small>
                        {new Date(item.dateTime).toLocaleString()}
                      </small>
                      <span className={`reminder-status ${
                        item.done ? 'completed' : overdue ? 'overdue' : ''
                      }`}>
                        {item.done ? 'Completed' : overdue ? 'Overdue' : 'Upcoming'}
                      </span>
                    </div>

                    <div className="reminder-action">
                      <button
                        type="button"
                        title={item.done ? 'Mark as pending' : 'Mark as completed'}
                        onClick={() => toggleReminder(item.id)}
                      >
                        {item.done ? '↶' : '✓'}
                      </button>
                      <button
                        type="button"
                        title="Delete reminder"
                        onClick={() => deleteReminder(item.id)}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </section>

      <section className="quick-section">
        <h3>Quick Tools</h3>
        <div className="quick-grid">
          <div className="quick-card">
            <span>💰</span>
            <strong>Expenses</strong>
            <small>Track your money</small>
          </div>
          <div className="quick-card">
            <span>🛒</span>
            <strong>Shopping List</strong>
            <small>Things to buy</small>
          </div>
          <div className="quick-card">
            <span>⏰</span>
            <strong>Reminders</strong>
            <small>Never forget</small>
          </div>
          <div className="quick-card">
            <span>🤖</span>
            <strong>AI Assistant</strong>
            <small>Coming soon</small>
          </div>
        </div>
      </section>

      <footer>Made with care by SANDIP</footer>
    </main>
  )
}

export default App
