import { Icon } from './Icon.jsx'

export function Header({ onNew, onDownload, downloading }) {
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark">
          <Icon name="wallet" size={18} />
        </span>
        <div>
          <strong>Ledgerly</strong>
          <p>CC Expenses</p>
        </div>
      </div>
      <div className="topbar-actions">
        <button className="btn ghost" type="button" onClick={onDownload} disabled={downloading}>
          <Icon name="download" size={16} />
          <span>{downloading ? 'Preparing…' : 'Download Excel'}</span>
        </button>
        <button className="btn primary" type="button" onClick={onNew}>
          <Icon name="plus" size={16} />
          <span>New Transaction</span>
        </button>
      </div>
    </header>
  )
}
