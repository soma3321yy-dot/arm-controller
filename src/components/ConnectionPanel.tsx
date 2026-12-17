import React, { useState } from 'react';
import {
  Wifi,
  WifiOff,
  RefreshCw,
  PlugZap,
  Unplug,
  X,
  AlertTriangle,
} from 'lucide-react';
import type { ConnectionState } from '../types/controller';
import { validateConnectionConfig } from '../utils/controllerMath';

interface ConnectionPanelProps {
  isOpen: boolean;
  onClose: () => void;
  macIp: string;
  macPort: string;
  autoReconnect: boolean;
  connectionState: ConnectionState;
  demoMode: boolean;
  onIpChange: (ip: string) => void;
  onPortChange: (port: string) => void;
  onAutoReconnectChange: (enabled: boolean) => void;
  onConnect: (url: string) => void;
  onDisconnect: () => void;
  onReconnect: () => void;
}

export const ConnectionPanel: React.FC<ConnectionPanelProps> = ({
  isOpen,
  onClose,
  macIp,
  macPort,
  autoReconnect,
  connectionState,
  demoMode,
  onIpChange,
  onPortChange,
  onAutoReconnectChange,
  onConnect,
  onDisconnect,
  onReconnect,
}) => {
  const [validationError, setValidationError] = useState<string | null>(null);
  const [wsProtocol, setWsProtocol] = useState<'ws' | 'wss'>('ws');

  if (!isOpen) return null;

  const pageProtocol =
    typeof window !== 'undefined' ? window.location.protocol : 'http:';
  const previewValidation = validateConnectionConfig(
    macIp,
    macPort,
    pageProtocol,
    wsProtocol,
  );

  const isConnected = connectionState.status === 'connected';
  const isConnecting =
    connectionState.status === 'connecting' ||
    connectionState.status === 'reconnecting';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateConnectionConfig(
      macIp,
      macPort,
      pageProtocol,
      wsProtocol,
    );
    if (!result.valid || !result.url) {
      setValidationError(result.error ?? 'Invalid connection details.');
      return;
    }
    setValidationError(null);
    onConnect(result.url);
  };

  const statusText = (() => {
    switch (connectionState.status) {
      case 'connected':
        return 'Connected to Mac helper';
      case 'connecting':
        return 'Connecting to Mac helper...';
      case 'reconnecting':
        return `Reconnecting (attempt ${connectionState.reconnectAttempt})...`;
      case 'error':
        return 'Connection failed';
      default:
        return 'Disconnected';
    }
  })();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="connection-panel-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#0A1124] border border-sky-500/25 shadow-2xl p-5 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            {isConnected ? (
              <Wifi className="w-5 h-5 text-emerald-400" />
            ) : (
              <WifiOff className="w-5 h-5 text-rose-400" />
            )}
            <h2
              id="connection-panel-title"
              className="font-display text-lg font-semibold text-white"
            >
              MacBook WebSocket Connection
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close connection panel"
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status summary bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5">
          <div className="flex items-center gap-2.5">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isConnected
                  ? 'bg-emerald-400'
                  : isConnecting
                    ? 'bg-amber-400'
                    : 'bg-rose-500'
              }`}
            />
            <span className="text-sm font-medium text-slate-100">
              {statusText}
            </span>
          </div>
          <div className="text-xs font-mono-tabular text-slate-400">
            Latency:{' '}
            <span className="text-cyan-300 font-semibold">
              {connectionState.latencyMs !== null
                ? `${connectionState.latencyMs} ms`
                : '-- ms'}
            </span>
          </div>
        </div>

        {demoMode && !isConnected && (
          <div className="mt-3 rounded-xl bg-cyan-950/40 border border-cyan-500/30 px-3.5 py-2.5 text-xs text-cyan-200">
            Demo Mode is currently active for local UI testing. Connect a real
            Mac helper below to transmit actual controller packets over Wi-Fi.
          </div>
        )}

        {(validationError || connectionState.errorMessage) && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2.5 rounded-xl bg-rose-950/50 border border-rose-500/40 px-3.5 py-2.5 text-xs text-rose-200"
          >
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{validationError || connectionState.errorMessage}</span>
          </div>
        )}

        {previewValidation.valid && previewValidation.mixedContentWarning && (
          <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-amber-950/40 border border-amber-500/35 px-3.5 py-2.5 text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              This page is served over HTTPS. Browsers may block unencrypted{' '}
              <code className="font-mono-tabular">ws://</code> connections to LAN
              IPs. For real LAN play, serve AirAim locally over HTTP on your
              MacBook or wrap the Mac helper with <code className="font-mono-tabular">wss://</code>.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="mac-ip-input"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                MacBook Local IP / Hostname
              </label>
              <input
                id="mac-ip-input"
                type="text"
                inputMode="decimal"
                placeholder="192.168.1.42"
                value={macIp}
                onChange={(e) => {
                  setValidationError(null);
                  onIpChange(e.target.value);
                }}
                className="w-full h-11 rounded-xl bg-[#050814] border border-slate-700 px-3.5 text-sm font-mono-tabular text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="mac-port-input"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                WebSocket Port
              </label>
              <input
                id="mac-port-input"
                type="text"
                inputMode="numeric"
                placeholder="8765"
                value={macPort}
                onChange={(e) => {
                  setValidationError(null);
                  onPortChange(e.target.value);
                }}
                className="w-full h-11 rounded-xl bg-[#050814] border border-slate-700 px-3.5 text-sm font-mono-tabular text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg bg-[#050814] border border-slate-700 p-0.5">
                <button
                  type="button"
                  onClick={() => setWsProtocol('ws')}
                  className={`px-2 py-0.5 rounded-md font-mono-tabular text-[11px] transition-colors ${
                    wsProtocol === 'ws'
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  ws://
                </button>
                <button
                  type="button"
                  onClick={() => setWsProtocol('wss')}
                  className={`px-2 py-0.5 rounded-md font-mono-tabular text-[11px] transition-colors ${
                    wsProtocol === 'wss'
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  wss://
                </button>
              </div>
              <span>
                <code className="font-mono-tabular text-sky-300">
                  {previewValidation.url ?? 'Invalid host/port'}
                </code>
              </span>
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-slate-300">
              <input
                type="checkbox"
                checked={autoReconnect}
                onChange={(e) => onAutoReconnectChange(e.target.checked)}
                className="w-4 h-4 accent-sky-500 rounded"
              />
              <span>Auto-reconnect</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="submit"
              disabled={isConnecting}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <PlugZap className="w-4 h-4" />
              <span>{isConnecting ? 'Connecting...' : 'Connect'}</span>
            </button>

            <button
              type="button"
              onClick={onDisconnect}
              disabled={!isConnected && !isConnecting}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Unplug className="w-4 h-4" />
              <span>Disconnect</span>
            </button>

            <button
              type="button"
              onClick={onReconnect}
              disabled={!connectionState.url && !previewValidation.valid}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-sky-500/35 hover:bg-sky-500/10 disabled:opacity-40 text-sky-300 text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reconnect</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
