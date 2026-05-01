import { useState, useCallback, useRef, useEffect } from 'react';
import {
  Copy,
  Check,
  Trash2,
  Save,
  History,
  Sun,
  Moon,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Minimize2,
  Maximize2,
  RotateCcw,
  X,
  Clock,
  FileJson,
  Braces,
} from 'lucide-react';
import {
  syntaxHighlight,
  formatJSON,
  minifyJSON,
  validateJSON,
  getJSONStats,
} from './utils/highlight';
import { useHistory, useTheme } from './hooks/useStorage';
import './App.css';

const SAMPLE_JSON = `{
  "app": "JSONforge",
  "version": "1.0.0",
  "features": ["format", "minify", "validate", "history"],
  "author": {
    "name": "Built with React + TypeScript",
    "typescript": true
  },
  "count": 42,
  "active": true,
  "tags": null
}`;

export default function App() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [mode, setMode] = useState<'format' | 'minify'>('format');
  const [validation, setValidation] = useState<{
    valid: boolean;
    error: string | null;
    lineNumber?: number;
  }>({ valid: false, error: null });
  const [copied, setCopied] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [saveLabel, setSaveLabel] = useState('');
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [stats, setStats] = useState<{
    keys: number;
    depth: number;
    size: string;
  } | null>(null);

  const { theme, toggleTheme } = useTheme();
  const {
    history,
    saveToHistory,
    removeFromHistory,
    clearHistory,
    renameItem,
  } = useHistory();
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const process = useCallback((text: string, m: 'format' | 'minify') => {
    if (!text.trim()) {
      setOutput('');
      setValidation({ valid: false, error: null });
      setStats(null);
      return;
    }
    const v = validateJSON(text);
    setValidation(v);
    if (v.valid) {
      const fn = m === 'format' ? formatJSON : minifyJSON;
      const { result } = fn(text);
      setOutput(result);
      setStats(getJSONStats(text));
    } else {
      setOutput('');
      setStats(null);
    }
  }, []);

  useEffect(() => {
    process(input, mode);
  }, [input, mode, process]);

  const handleCopy = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = () => {
    if (!output) return;
    saveToHistory(output, saveLabel || undefined);
    setShowSaveDialog(false);
    setSaveLabel('');
  };

  const handleLoadHistory = (content: string) => {
    setInput(content);
    setShowHistory(false);
  };

  const handleClear = () => {
    setInput('');
    setOutput('');
    setValidation({ valid: false, error: null });
    setStats(null);
    textareaRef.current?.focus();
  };

  const lineCount = input.split('\n').length;

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <div className="logo">
            <Braces size={18} />
            <span>JSON</span>
            <span className="logo-accent">Formatter</span>
          </div>
        </div>
        <div className="header-center">
          <div className="mode-tabs">
            <button
              className={`mode-tab ${mode === 'format' ? 'active' : ''}`}
              onClick={() => setMode('format')}
            >
              <Maximize2 size={13} />
              Format
            </button>
            <button
              className={`mode-tab ${mode === 'minify' ? 'active' : ''}`}
              onClick={() => setMode('minify')}
            >
              <Minimize2 size={13} />
              Minify
            </button>
          </div>
        </div>
        <div className="header-right">
          <button
            className="icon-btn"
            onClick={() => setShowHistory(!showHistory)}
            title="History"
          >
            <History size={16} />
            {history.length > 0 && (
              <span className="badge">{history.length}</span>
            )}
          </button>
          <button
            className="icon-btn"
            onClick={toggleTheme}
            title="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      <div className="main">
        {showHistory && (
          <aside className="sidebar">
            <div className="sidebar-header">
              <span>Riwayat</span>
              <div style={{ display: 'flex', gap: 6 }}>
                {history.length > 0 && (
                  <button className="text-btn danger" onClick={clearHistory}>
                    Hapus semua
                  </button>
                )}
                <button
                  className="icon-btn"
                  onClick={() => setShowHistory(false)}
                >
                  <X size={14} />
                </button>
              </div>
            </div>
            {history.length === 0 ? (
              <div className="empty-history">
                <Clock size={28} />
                <p>Belum ada riwayat</p>
              </div>
            ) : (
              <ul className="history-list">
                {history.map((item) => (
                  <li key={item.id} className="history-item">
                    {renamingId === item.id ? (
                      <div className="rename-form">
                        <input
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              renameItem(item.id, renameValue);
                              setRenamingId(null);
                            }
                            if (e.key === 'Escape') setRenamingId(null);
                          }}
                          autoFocus
                        />
                      </div>
                    ) : (
                      <>
                        <button
                          className="history-load"
                          onClick={() => handleLoadHistory(item.content)}
                        >
                          <FileJson size={13} />
                          <div className="history-meta">
                            <span className="history-label">{item.label}</span>
                            <span className="history-info">
                              {item.size} ·{' '}
                              {new Date(item.savedAt).toLocaleDateString(
                                'id-ID',
                              )}
                            </span>
                          </div>
                          <ChevronRight size={12} className="chevron" />
                        </button>
                        <div className="history-actions">
                          <button
                            onClick={() => {
                              setRenamingId(item.id);
                              setRenameValue(item.label);
                            }}
                            className="tiny-btn"
                          >
                            Rename
                          </button>
                          <button
                            onClick={() => removeFromHistory(item.id)}
                            className="tiny-btn danger"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}

        <div className="editor-area">
          <div className="panel">
            <div className="panel-header">
              <div className="panel-title">
                Input
                {input && <span className="line-count">{lineCount} baris</span>}
              </div>
              <div className="panel-actions">
                {!input && (
                  <button
                    className="text-btn"
                    onClick={() => setInput(SAMPLE_JSON)}
                  >
                    Coba contoh
                  </button>
                )}
                {input && (
                  <button
                    className="icon-btn sm"
                    onClick={handleClear}
                    title="Reset"
                  >
                    <RotateCcw size={13} />
                  </button>
                )}
              </div>
            </div>
            <div className="input-wrapper">
              <div className="line-numbers">
                {Array.from({ length: Math.max(lineCount, 1) }, (_, i) => (
                  <div key={i} className="line-num">
                    {i + 1}
                  </div>
                ))}
              </div>
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Paste JSON di sini..."
                spellCheck={false}
                className="editor-textarea"
              />
            </div>
            <div
              className={`status-bar ${!input.trim() ? '' : validation.valid ? 'valid' : 'invalid'}`}
            >
              {!input.trim() ? (
                <span className="status-idle">Siap menerima JSON</span>
              ) : validation.valid ? (
                <>
                  <CheckCircle2 size={13} />
                  <span>JSON valid</span>
                  {stats && (
                    <span className="stats">
                      {stats.keys} key · kedalaman {stats.depth} · {stats.size}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <AlertCircle size={13} />
                  <span className="error-msg">
                    {validation.error}
                    {validation.lineNumber &&
                      ` (baris ~${validation.lineNumber})`}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="divider">
            <div className="divider-arrow">
              <ChevronRight size={16} />
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <div className="panel-title">
                Output
                {output && (
                  <span className="mode-badge">
                    {mode === 'format' ? 'formatted' : 'minified'}
                  </span>
                )}
              </div>
              <div className="panel-actions">
                {output && (
                  <>
                    <button
                      className="text-btn accent"
                      onClick={() => setShowSaveDialog(true)}
                    >
                      <Save size={13} />
                      Simpan
                    </button>
                    <button
                      className={`text-btn ${copied ? 'success' : 'accent'}`}
                      onClick={handleCopy}
                    >
                      {copied ? <Check size={13} /> : <Copy size={13} />}
                      {copied ? 'Tersalin!' : 'Salin'}
                    </button>
                  </>
                )}
              </div>
            </div>
            <div className="output-wrapper">
              {output ? (
                <pre
                  className="output-pre"
                  dangerouslySetInnerHTML={{ __html: syntaxHighlight(output) }}
                />
              ) : (
                <div className="output-empty">
                  {input.trim() && !validation.valid ? (
                    <div className="empty-error">
                      <AlertCircle size={32} />
                      <p>Perbaiki error JSON-mu dulu</p>
                    </div>
                  ) : (
                    <div className="empty-placeholder">
                      <Braces size={32} />
                      <p>Hasil akan muncul di sini</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showSaveDialog && (
        <div className="modal-overlay" onClick={() => setShowSaveDialog(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span>Simpan ke Riwayat</span>
              <button
                className="icon-btn"
                onClick={() => setShowSaveDialog(false)}
              >
                <X size={14} />
              </button>
            </div>
            <input
              className="modal-input"
              placeholder={`JSON ${new Date().toLocaleTimeString('id-ID')}`}
              value={saveLabel}
              onChange={(e) => setSaveLabel(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSave()}
              autoFocus
            />
            <div className="modal-actions">
              <button
                className="btn-cancel"
                onClick={() => setShowSaveDialog(false)}
              >
                Batal
              </button>
              <button className="btn-save" onClick={handleSave}>
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
