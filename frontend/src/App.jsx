import { useState, useEffect, useLayoutEffect, useRef } from "react";
import axios from "axios";
import "./mobile.css";
import { 
  FolderArchive, User, LogOut, Plus, Calendar, 
  Phone, Mail, FileText, Edit, RefreshCw, X, Search, 
  MapPin, CreditCard, Bot, Send, ShieldAlert,
  Printer, FileDown, Paperclip, Eye, Trash2, ZoomIn, ZoomOut, Minimize2, Maximize2, Scan,
  ChartColumn, Settings, Clock, ChevronDown, File, ExternalLink, CheckCircle, Users, Bell,
  AlertCircle, Brain, Briefcase, Sun, Moon, Lock, EyeOff, Loader2,
  Database, HardDrive, UserPlus, MoreVertical, MoreHorizontal, Menu, ChevronLeft, ChevronRight
} from "lucide-react";
import jsPDF from "jspdf";
import { zipSync } from "fflate";

axios.defaults.baseURL = import.meta.env.VITE_API_URL || "";

// --- ESTILOS GLOBALES ---
const globalCss = `
  /* Variables CSS de tema (modo oscuro = diseño original) */
  :root {
    --bg-app: #0f172a;
    --bg-card: #1e293b;
    --bg-input: #0f172a;
    --text-main: #f1f5f9;
    --text-sub: #94a3b8;
    --border-color: #334155;
  }
  .theme-light {
    --bg-app: #f8fafc;
    --bg-card: #ffffff;
    --bg-input: #ffffff;
    --text-main: #0f172a;
    --text-sub: #475569;
    --border-color: #cbd5e1;
  }

  .btn-interactive { transition: all 0.2s ease-in-out; transform-origin: center; }
  .btn-interactive:hover { transform: scale(1.03); filter: brightness(1.15); box-shadow: 0 4px 12px rgba(0,0,0,0.3); z-index: 10; }
  .btn-interactive:active { transform: scale(0.97); }
  
  .btn-danger:hover { color: #fff !important; background-color: #ef4444 !important; }
  .btn-warning:hover { color: #fff !important; background-color: #f59e0b !important; }
  .btn-info:hover { color: #fff !important; background-color: #3b82f6 !important; }
  .btn-deep-blue:hover { background-color: #0052cc !important; filter: none; box-shadow: 0 6px 16px rgba(0, 61, 153, 0.45); }
  .btn-attach:hover { background-color: rgba(0, 61, 153, 0.6) !important; }
  .glass-select-menu { position: absolute; top: calc(100% + 4px); left: 0; right: 0; z-index: 40; max-height: 176px; overflow-y: auto; padding: 4px; border-radius: 8px; background-color: rgba(15, 23, 42, 0.97); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border: 1px solid rgba(255, 255, 255, 0.14); box-shadow: 0 18px 36px -12px rgba(0, 0, 0, 0.75); animation: fadeInScale 0.15s ease-out forwards; }
  .glass-select-item { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; padding: 8px 10px; border: none; border-radius: 6px; background-color: transparent; color: #e2e8f0; font-family: inherit; font-size: 13px; text-align: left; cursor: pointer; transition: background-color 0.15s ease, color 0.15s ease; }
  .glass-select-item:hover { background-color: rgba(0, 82, 204, 0.3); color: #ffffff; }
  .glass-select-item.is-active { background-color: rgba(0, 82, 204, 0.45); color: #ffffff; font-weight: 700; }

  .card-interactive { transition: all 0.3s ease; border-left: 4px solid #0d9488; }
  .card-interactive:hover { transform: translateX(6px); background-color: var(--bg-card) !important; box-shadow: 0 8px 20px rgba(0,0,0,0.4); border-left: 4px solid #34d399; }
  
  .input-interactive { transition: all 0.3s ease; box-sizing: border-box; }
  .input-interactive:focus { border-color: #0d9488 !important; box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.25); outline: none; transform: scale(1.01); }
  
  @keyframes fadeInScale { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
  .modal-animate { animation: fadeInScale 0.2s ease-out forwards; }

  @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

  /* Escáner & Láser QR Animación */
  @keyframes laserScan { 
    0% { top: 0%; } 
    50% { top: 100%; } 
    100% { top: 0%; } 
  }
  .laser-line { 
    position: absolute; left: 0; right: 0; height: 3px; 
    background-color: #10b981; box-shadow: 0 0 12px #10b981; 
    animation: laserScan 2s linear infinite; 
  }

  ::-webkit-scrollbar { width: 8px; }
  ::-webkit-scrollbar-track { background: var(--bg-app); }
  ::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 4px; }
  ::-webkit-scrollbar-thumb:hover { background: #475569; }

  .btn-glass {
    display: flex; align-items: center; gap: 6px; padding: 6px 10px;
    background-color: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: #cbd5e1;
    border-radius: 6px; font-size: 12px; font-weight: 600; cursor: pointer;
  }
  .btn-glass:hover { background-color: rgba(13, 148, 136, 0.2); border-color: rgba(13, 148, 136, 0.5); color: #ffffff; }
  .btn-glass:disabled { opacity: 0.55; cursor: not-allowed; }
  .btn-glass:disabled:hover { transform: none; filter: none; box-shadow: none; background-color: rgba(255, 255, 255, 0.05); border-color: rgba(255, 255, 255, 0.1); color: #cbd5e1; }
  .btn-glass-icon { padding: 6px; }

  .btn-pill-filter { opacity: 0.72; }
  .btn-pill-filter:hover { opacity: 1; }
  .btn-pill-filter.is-active { opacity: 1; box-shadow: 0 6px 16px rgba(0, 0, 0, 0.35); }

  .vault-row { transition: background-color 0.15s ease; }
  .vault-row:hover { background-color: rgba(255, 255, 255, 0.04); }

  .vault-cards { display: none; }
  .vault-card-item { display: flex; flex-direction: column; gap: 8px; padding: 12px; background-color: rgba(15, 23, 42, 0.75); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 10px; }
  .vault-card-top { display: flex; align-items: center; gap: 10px; }
  .vault-card-avatar { width: 36px; height: 36px; flex-shrink: 0; border-radius: 50%; display: flex; align-items: center; justify-content: center; background-color: rgba(0, 82, 204, 0.4); border: 1px solid rgba(147, 197, 253, 0.45); color: #93c5fd; font-size: 13px; font-weight: 700; }
  .vault-card-id { flex: 1 1 auto; min-width: 0; }
  .vault-card-name { font-size: 14px; font-weight: 700; color: #ffffff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .vault-card-cedula { font-size: 12px; color: #38bdf8; }
  .vault-card-actions { display: flex; gap: 6px; flex-shrink: 0; }
  .vault-card-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
  .vault-card-cargo { font-size: 12px; color: #cbd5e1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .vault-card-status { display: inline-flex; align-items: center; justify-content: center; height: 22px; padding: 0 10px; box-sizing: border-box; border-radius: 999px; font-size: 11px; font-weight: bold; line-height: 1; flex-shrink: 0; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  .vault-note { transition: color 0.15s ease, border-color 0.15s ease, background-color 0.15s ease; }
  .vault-note:hover { color: #e2e8f0; border-color: rgba(255, 255, 255, 0.25); background-color: rgba(255, 255, 255, 0.08); }

  .panel-expand { animation: fadeInScale 0.18s ease-out forwards; }

  .btn-electric-blue:hover { background-color: #1d68e0 !important; filter: brightness(1.1); transform: translateY(-2px); box-shadow: 0 8px 20px rgba(0, 82, 204, 0.5); }

  .visor-panel:focus { outline: none; }
  .visor-item { transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease; }

  .visor-field { background-color: rgba(15, 23, 42, 0.4); border: 1px solid rgba(30, 41, 59, 0.7); border-radius: 8px; transition: border-color 0.15s ease, background-color 0.15s ease; }
  .visor-field:hover { border-color: rgba(51, 65, 85, 0.8); background-color: rgba(30, 41, 59, 0.5); }
  .visor-field-label svg { flex-shrink: 0; }
  .visor-back-btn { display: none; }
  .visor-item:focus, .visor-item:focus-visible { outline: none; box-shadow: none; }

  .preview-panel:focus { outline: none; }
  .preview-stage--image { cursor: grab; }
  .preview-stage--image.is-panning { cursor: grabbing; user-select: none; -webkit-user-select: none; }
  .preview-panel:fullscreen, .preview-panel:-webkit-full-screen {
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    z-index: 100000;
  }
  .preview-zoom-btn:hover { background-color: rgba(147, 197, 253, 0.2); color: #fff; }
  .preview-stage::-webkit-scrollbar { width: 10px; height: 10px; }

  @keyframes enterFadeUp { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
  @keyframes statsBarGrow { from { transform: scaleX(0); } to { transform: scaleX(1); } }

  .tab-enter { animation: enterFadeUp 0.5s ease both; }
  .stats-bar { transform-origin: left center; animation: statsBarGrow 0.65s cubic-bezier(0.22, 1, 0.36, 1) both; transition: filter 0.2s ease, box-shadow 0.2s ease; cursor: pointer; }
  .stats-row { transition: background-color 0.2s ease; }
  .stats-row:hover { background-color: rgba(0, 82, 204, 0.16); }
  .stats-row:hover .stats-bar { filter: brightness(1.35) saturate(1.25); box-shadow: 0 0 10px rgba(56, 189, 248, 0.55); }

  @keyframes selectPop { from { opacity: 0.4; transform: scale(0.97); } to { opacity: 1; transform: none; } }
  .visor-item[data-selected="true"] { animation: selectPop 0.3s ease both; }

  .searchBarWrapper .searchIcon { transition: opacity 0.2s ease; }
  .searchBarWrapper:has(.input-interactive:focus) .searchIcon { opacity: 0.4; }

  .modal-close-btn { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 50%; background-color: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.12); color: #cbd5e1; cursor: pointer; transition: all 0.2s ease; }
  .modal-close-btn:hover { background-color: rgba(255, 255, 255, 0.16); border-color: rgba(255, 255, 255, 0.32); color: #ffffff; box-shadow: 0 0 14px rgba(56, 189, 248, 0.35); }
  .upload-panel { display: flex; flex-direction: column; gap: 12px; padding: 16px; border-radius: 12px; background-color: rgba(15, 23, 42, 0.6); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); border: 1px solid rgba(255, 255, 255, 0.08); }
  .file-pick-btn { display: inline-flex; align-items: center; gap: 7px; padding: 9px 14px; border-radius: 8px; background-color: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.14); color: #e2e8f0; font-size: 12.5px; font-weight: 600; cursor: pointer; transition: all 0.2s ease; }
  .file-pick-btn:hover { background-color: rgba(0, 82, 204, 0.16); border-color: rgba(0, 82, 204, 0.55); color: #ffffff; }
  .file-name-pill { display: inline-flex; align-items: center; gap: 6px; min-width: 0; max-width: 100%; padding: 5px 6px 5px 11px; border-radius: 999px; background-color: rgba(56, 189, 248, 0.1); border: 1px solid rgba(56, 189, 248, 0.35); color: #38bdf8; font-size: 12px; font-weight: 600; }
  .file-drop-x { display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; padding: 0; border-radius: 50%; background-color: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.14); color: #94a3b8; cursor: pointer; flex-shrink: 0; transition: all 0.2s ease; }
  .file-drop-x:hover { background-color: rgba(239, 68, 68, 0.2); border-color: rgba(239, 68, 68, 0.5); color: #f87171; }
  .mode-pill { padding: 5px 14px; border-radius: 999px; border: 1px solid rgba(255, 255, 255, 0.14); background-color: rgba(255, 255, 255, 0.05); color: var(--text-sub); font-size: 12px; font-weight: 600; cursor: pointer; transition: all 0.2s ease; }
  .mode-pill:hover { border-color: rgba(0, 82, 204, 0.55); color: #ffffff; }
  .mode-pill[data-active="true"] { background-color: #0052cc; border-color: #0052cc; color: #ffffff; box-shadow: 0 0 12px rgba(0, 82, 204, 0.45); }
  .upload-submit { width: 100%; padding: 11px; border: none; border-radius: 8px; background-color: #0052cc; color: #ffffff; font-size: 14px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.2s ease; }
  .upload-submit:hover:not(:disabled) { background-color: #0066ff; box-shadow: 0 0 16px rgba(0, 82, 204, 0.5); }
  .upload-submit:disabled { opacity: 0.7; cursor: wait; }
  .doc-scroll { display: flex; flex-direction: column; max-height: 240px; overflow-y: auto; padding-right: 6px; }
  .doc-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 6px; border-bottom: 1px solid rgba(255, 255, 255, 0.1); transition: background-color 0.2s ease; }
  .doc-row:hover { background-color: rgba(0, 82, 204, 0.1); }
  .doc-meta-badge { display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 999px; font-size: 10.5px; font-weight: 600; line-height: 1.4; white-space: nowrap; }
  .doc-view-btn { display: inline-flex; align-items: center; gap: 5px; padding: 6px 11px; border-radius: 6px; background-color: rgba(2, 6, 23, 0.6); border: 1px solid rgba(255, 255, 255, 0.12); color: #cbd5e1; font-size: 11.5px; font-weight: 600; cursor: pointer; transition: all 0.2s ease; }
  .doc-view-btn:hover { background-color: rgba(2, 6, 23, 0.9); border-color: rgba(56, 189, 248, 0.5); color: #ffffff; box-shadow: 0 0 12px rgba(56, 189, 248, 0.25); }
  .doc-del-btn { display: inline-flex; align-items: center; justify-content: center; padding: 6px; border-radius: 6px; background-color: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.1); color: #94a3b8; cursor: pointer; transition: all 0.2s ease; }
  .doc-del-btn:hover { background-color: rgba(239, 68, 68, 0.16); border-color: rgba(239, 68, 68, 0.5); color: #f87171; }
  .docs-modal-grid { display: flex; align-items: stretch; }
  .docs-modal-left { flex: 1 1 42%; min-width: 0; padding-right: 18px; border-right: 1px solid rgba(255, 255, 255, 0.08); }
  .docs-modal-right { flex: 1 1 58%; min-width: 0; padding-left: 18px; display: flex; flex-direction: column; }
  .docs-side-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding-bottom: 10px; margin-bottom: 4px; border-bottom: 1px solid rgba(255, 255, 255, 0.12); }
  .docs-guest-note { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 26px 18px; border-radius: 12px; background-color: rgba(15, 23, 42, 0.6); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); border: 1px solid rgba(255, 255, 255, 0.08); color: var(--text-sub); text-align: center; font-size: 12.5px; line-height: 1.5; }

  .app-sidebar { position: sticky; top: 0; align-self: flex-start; display: flex; flex-direction: column; width: 250px; height: 100vh; box-sizing: border-box; flex-shrink: 0; padding: 18px 14px; gap: 6px; background-color: rgba(9, 17, 34, 0.86); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); border-right: 1px solid rgba(255, 255, 255, 0.1); transition: width 0.25s ease, padding 0.25s ease; overflow: hidden; z-index: 900; }
  .app-sidebar.is-collapsed { width: 76px; padding: 18px 10px; }
  .sidebar-brand { display: flex; align-items: center; gap: 10px; padding: 2px 6px 14px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); white-space: nowrap; }
  .sidebar-brand-text { font-size: 17px; font-weight: 800; color: #ffffff; letter-spacing: 0.2px; }
  .sidebar-nav { display: flex; flex-direction: column; gap: 6px; flex: 1; padding-top: 16px; }
  .sidebar-item { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 44px; padding: 11px 12px; background-color: transparent; border: 1px solid transparent; border-radius: 10px; color: #94a3b8; font-size: 14px; font-weight: 600; text-align: left; white-space: nowrap; cursor: pointer; transition: all 0.2s ease; }
  .sidebar-item:hover { background-color: rgba(255, 255, 255, 0.07); color: #e2e8f0; }
  .sidebar-item:focus-visible { outline: none; box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.5); }
  .sidebar-item.active { background-image: linear-gradient(90deg, rgba(0, 82, 204, 0.45), rgba(0, 82, 204, 0.12)); border-color: rgba(56, 189, 248, 0.35); color: #ffffff; box-shadow: inset 3px 0 0 #38bdf8, 0 4px 14px rgba(0, 82, 204, 0.25); }
  .sidebar-item-icon { display: flex; flex-shrink: 0; }
  .sidebar-item-label { overflow: hidden; text-overflow: ellipsis; }
  .sidebar-foot { display: flex; flex-direction: column; gap: 8px; padding-top: 12px; border-top: 1px solid rgba(255, 255, 255, 0.08); }
  .sidebar-user { display: flex; align-items: center; gap: 10px; width: 100%; min-width: 0; padding: 8px; border-radius: 12px; background-color: transparent; border: 1px solid transparent; color: inherit; font-family: inherit; text-align: left; cursor: pointer; transition: background-color 0.2s ease, border-color 0.2s ease; }
  .sidebar-user:hover { background-color: rgba(30, 41, 59, 0.6); }
  .sidebar-user.is-open { background-color: rgba(30, 41, 59, 0.75); border-color: rgba(255, 255, 255, 0.1); }
  .sidebar-user-menu-icon { display: flex; flex-shrink: 0; margin-left: auto; color: #94a3b8; transition: color 0.2s ease; }
  .sidebar-user:hover .sidebar-user-menu-icon, .sidebar-user.is-open .sidebar-user-menu-icon { color: #e2e8f0; }
  .sidebar-avatar { display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; flex-shrink: 0; border-radius: 50%; background-color: rgba(13, 148, 136, 0.25); border: 1px solid rgba(13, 148, 136, 0.55); color: #5eead4; font-size: 13px; font-weight: 700; }
  .sidebar-user-meta { display: flex; flex-direction: row; align-items: center; gap: 8px; min-width: 0; text-align: left; }
  .sidebar-user-name { font-size: 12.5px; font-weight: 700; color: #e2e8f0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
  .sidebar-user-role { flex-shrink: 0; font-size: 10px; font-weight: 600; color: #38bdf8; letter-spacing: 0.4px; padding: 2px 6px; border-radius: 6px; background-color: rgba(56, 189, 248, 0.1); border: 1px solid rgba(56, 189, 248, 0.2); }
  .user-menu-popover { width: 232px; box-sizing: border-box; padding: 8px; height: auto; border-radius: 12px; background-color: rgba(15, 23, 42, 0.92); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid rgba(51, 65, 85, 0.6); box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.75); animation: fadeInScale 0.15s ease-out forwards; }
  .user-menu-head { display: flex; flex-direction: column; gap: 1px; padding: 2px 6px 4px; min-width: 0; }
  .user-menu-name { font-size: 13px; font-weight: 700; color: #f1f5f9; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .user-menu-role { font-size: 11px; font-weight: 600; color: #38bdf8; letter-spacing: 0.3px; }
  .user-menu-sep { height: 1px; margin: 4px 4px; background-color: rgba(51, 65, 85, 0.6); }
  .user-menu-item { display: flex; align-items: center; gap: 8px; width: 100%; padding: 6px 8px; border: none; border-radius: 7px; background-color: transparent; color: #cbd5e1; font-family: inherit; font-size: 13px; font-weight: 500; text-align: left; cursor: pointer; transition: background-color 0.15s ease, color 0.15s ease; }
  .user-menu-item:hover { background-color: rgba(30, 41, 59, 0.8); color: #ffffff; }
  .user-menu-item-logout { color: #f87171; }
  .user-menu-item-logout:hover { background-color: rgba(239, 68, 68, 0.1); color: #f87171; }
  .user-menu-badge { display: flex; align-items: center; justify-content: center; margin-left: auto; min-width: 16px; height: 16px; padding: 0 4px; box-sizing: border-box; border-radius: 999px; background-color: #ef4444; color: #ffffff; font-size: 9px; font-weight: 700; }
  .sidebar-toggle { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 40px; padding: 9px 12px; border-radius: 10px; background-color: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); color: #94a3b8; font-size: 12.5px; font-weight: 600; cursor: pointer; transition: all 0.2s ease; }
  .sidebar-toggle:hover { background-color: rgba(255, 255, 255, 0.12); color: #ffffff; border-color: rgba(255, 255, 255, 0.22); }
  .app-sidebar.is-collapsed .sidebar-brand { justify-content: center; padding-left: 0; padding-right: 0; }
  .app-sidebar.is-collapsed .sidebar-brand-text,
  .app-sidebar.is-collapsed .sidebar-item-label,
  .app-sidebar.is-collapsed .sidebar-user-meta,
  .app-sidebar.is-collapsed .sidebar-toggle-text { display: none; }
  .app-sidebar.is-collapsed .sidebar-item { justify-content: center; padding-left: 0; padding-right: 0; }
  .app-sidebar.is-collapsed .sidebar-user { justify-content: center; padding-left: 0; padding-right: 0; }
  .app-sidebar.is-collapsed .sidebar-user-menu-icon { display: none; }
  .app-sidebar.is-collapsed .sidebar-toggle { justify-content: center; padding-left: 0; padding-right: 0; }
  .sidebar-overlay { display: none; position: fixed; inset: 0; background-color: rgba(2, 6, 23, 0.6); backdrop-filter: blur(2px); -webkit-backdrop-filter: blur(2px); z-index: 899; }
  .sidebar-burger { display: none; align-items: center; justify-content: center; width: 36px; height: 36px; flex-shrink: 0; border-radius: 10px; background-color: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.14); color: #e2e8f0; cursor: pointer; transition: all 0.2s ease; }
  .sidebar-burger:hover { background-color: rgba(255, 255, 255, 0.14); }

  .login-split-left { position: relative; z-index: 10; width: 50%; display: flex; align-items: center; justify-content: center; padding: 30px; box-sizing: border-box; overflow-y: auto; background: radial-gradient(1100px 650px at 30% 40%, rgba(13, 148, 136, 0.14), transparent 62%), linear-gradient(165deg, #0a1122 0%, #0f172a 55%, #0b1526 100%); }
  .login-split-right { position: relative; width: 50%; display: flex; align-items: center; justify-content: center; overflow: hidden; box-sizing: border-box; border-left: 1px solid rgba(255, 255, 255, 0.08); }
  .login-split-right::before { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(2, 6, 23, 0.7), rgba(2, 6, 23, 0.42) 55%, rgba(2, 6, 23, 0.78)); }
  .login-hero { position: relative; z-index: 10; display: flex; flex-direction: column; align-items: center; text-align: center; max-width: 28rem; padding: 24px; box-sizing: border-box; }
  .login-hero-logo { display: block; width: 128px; height: 128px; object-fit: contain; margin-bottom: 1.5rem; cursor: pointer; filter: drop-shadow(0 0 25px rgba(56, 189, 248, 0.4)); transition: all 0.3s ease-out; }
  .login-hero-logo:hover { filter: drop-shadow(0 0 55px rgba(56, 189, 248, 0.9)); transform: scale(1.05); }
  .login-hero-title { margin: 0; font-size: clamp(38px, 4.5vw, 62px); font-weight: 900; color: #ffffff; letter-spacing: 2px; line-height: 1.05; text-shadow: 0 0 24px rgba(0, 229, 255, 0.35); }
  .login-hero-subtitle { margin: 10px 0 0; font-size: clamp(16px, 1.7vw, 22px); font-weight: 600; color: #67e8f9; letter-spacing: 0.6px; }
  .login-hero-desc { margin: 14px 0 0; font-size: clamp(13px, 1.1vw, 15px); color: #cbd5e1; line-height: 1.65; max-width: 26rem; }

  .header { display: none; }

  .form-compact { gap: 9px !important; }
  .form-compact input,
  .form-compact textarea,
  .form-compact select,
  .form-compact .glass-select-trigger { padding-top: 9px !important; padding-bottom: 9px !important; }
  .form-compact .input-group { gap: 4px !important; }
`;

const BarChartTable = ({ title, rows, delay }) => {
  const total = rows.reduce((acc, row) => acc + row.value, 0);
  const max = Math.max(1, ...rows.map((row) => row.value));
  const headerCell = { fontSize: "11px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--text-sub)", borderBottom: "1px solid var(--border-color)", paddingBottom: "8px" };

  return (
    <div className="tab-enter" style={{ flex: "1 1 440px", minWidth: 0, backgroundColor: "var(--bg-app)", padding: "24px 22px", borderRadius: "12px", border: "1px dashed var(--border-color)", animationDelay: `${delay || 0}ms` }}>
      <h4 style={{ margin: "0 0 14px", color: "var(--text-main)", fontSize: "17px" }}>{title}</h4>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th style={{ ...headerCell, textAlign: "left", paddingRight: "10px" }}>Categoría</th>
            <th style={{ ...headerCell, textAlign: "left" }}>Distribución</th>
            <th style={{ ...headerCell, textAlign: "right", paddingLeft: "10px" }}>Expedientes</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const pct = total > 0 ? Math.round((row.value / total) * 100) : 0;
            return (
              <tr key={row.label} className="stats-row">
                <td style={{ padding: "10px 10px 10px 0", fontSize: "13px", color: "var(--text-main)", whiteSpace: "nowrap", borderBottom: "1px solid var(--border-color)" }}>{row.label}</td>
                <td style={{ padding: "10px 0", borderBottom: "1px solid var(--border-color)" }}>
                  <div style={{ height: "14px", borderRadius: "7px", backgroundColor: "rgba(148, 163, 184, 0.2)", minWidth: "70px" }}>
                    <div className="stats-bar" style={{ height: "100%", width: `${row.value === 0 ? 0 : Math.max(4, (row.value / max) * 100)}%`, borderRadius: "7px", background: "linear-gradient(90deg, #0052cc 0%, #0d9488 100%)", animationDelay: `${index * 70}ms` }} />
                  </div>
                </td>
                <td style={{ padding: "10px 0 10px 10px", textAlign: "right", fontSize: "16px", fontWeight: "800", color: "var(--text-main)", whiteSpace: "nowrap", borderBottom: "1px solid var(--border-color)" }}>
                  {row.value}
                  <span style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "var(--text-sub)" }}>{pct} %</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

const GlassSelect = ({ value, onChange, options }) => {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));

  useEffect(() => {
    if (!open) return;
    const onOutsideDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
    };
    const onEscape = (event) => {
      if (event.key === "Escape") {
        event.stopImmediatePropagation();
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutsideDown);
    document.addEventListener("keydown", onEscape, true);
    return () => {
      document.removeEventListener("mousedown", onOutsideDown);
      document.removeEventListener("keydown", onEscape, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const list = listRef.current;
    if (!list) return;
    const onWheel = (event) => {
      event.preventDefault();
      list.scrollTop += event.deltaY;
    };
    list.addEventListener("wheel", onWheel, { passive: false });
    return () => list.removeEventListener("wheel", onWheel);
  }, [open]);

  const openMenu = () => {
    setActiveIndex(selectedIndex);
    setOpen(true);
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      if (!open) {
        openMenu();
        return;
      }
      if (event.key === "ArrowDown") setActiveIndex((index) => Math.min(options.length - 1, index + 1));
      else setActiveIndex((index) => Math.max(0, index - 1));
    } else if ((event.key === "Enter" || event.key === " ") && open) {
      event.preventDefault();
      event.stopPropagation();
      const option = options[activeIndex];
      if (option) {
        onChange(option.value);
        setOpen(false);
      }
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} style={{ position: "relative" }} onKeyDown={handleKeyDown}>
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : openMenu())}
        aria-haspopup="listbox"
        aria-expanded={open}
        style={{ ...styles.formInput, position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", paddingRight: "30px", cursor: "pointer", textAlign: "left" }}
        className="input-interactive glass-select-trigger"
      >
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{options[selectedIndex] ? options[selectedIndex].label : ""}</span>
        <ChevronDown size={15} style={{ position: "absolute", right: "10px", top: "50%", transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s ease", pointerEvents: "none", color: "#94a3b8" }} />
      </button>
      {open && (
        <div ref={listRef} role="listbox" className="glass-select-menu">
          {options.map((option, index) => (
            <button
              type="button"
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              className={`glass-select-item${index === activeIndex ? " is-active" : ""}`}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => { onChange(option.value); setOpen(false); }}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const WORK_STATUS_LABELS = {
  ACTIVO: "Activos",
  EGRESADO: "Egresados",
  "SEGURO SOCIAL": "Seguro Social",
  JUBILADO: "Jubilados",
  VACACIONES: "Vacaciones",
  FALLECIDO: "Fallecidos",
  "SIN ESTADO": "Sin estado",
};

const WORK_STATUS_ORDER = ["ACTIVO", "VACACIONES", "EGRESADO", "JUBILADO", "SEGURO SOCIAL", "FALLECIDO", "SIN ESTADO"];

const parseWorkerHistory = (medicalHistory) => {
  const fullMatch = medicalHistory ? medicalHistory.match(/^\[ESTADO: (.*?)\] \[DOCS: (.*?)\] - (.*)$/) : null;
  const partialMatch = medicalHistory ? medicalHistory.match(/^\[ESTADO: (.*?)\] - (.*)$/) : null;

  let workStatus = "ACTIVO", docStatus = "PENDIENTE", notes = medicalHistory || "Sin observaciones.";
  if (fullMatch) {
    workStatus = fullMatch[1];
    docStatus = fullMatch[2];
    notes = fullMatch[3];
  } else if (partialMatch) {
    workStatus = partialMatch[1];
    notes = partialMatch[2];
  }

  return { workStatus, docStatus, notes };
};

const formatDate = (value) => {
  if (!value) return "No registrado";
  const parts = String(value).split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : value;
};

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

const NAME_INPUT_PATTERN = /[^\p{L}\s'-]/gu;

const NAME_TEST_PATTERN = /^[\p{L}][\p{L}\s'-]*$/u;

const sanitizeNameInput = (value) => String(value ?? "").replace(NAME_INPUT_PATTERN, "");

const sanitizeDigitsInput = (value, max) =>
  String(value ?? "").replace(/\D+/g, "").slice(0, max);

const parseStoredCedula = (stored) => {
  const raw = String(stored ?? "").trim().toUpperCase();
  const match = raw.match(/^(V|E|J)-?(\d{1,10})$/);
  if (match) return { prefix: match[1], digits: match[2] };
  const digits = raw.replace(/\D+/g, "").slice(0, 10);
  return { prefix: "V", digits };
};

const CEDULA_PREFIX_OPTIONS = ["V", "E", "J"];

const NAME_FIELD_ERROR =
  "Los Nombres y Apellidos solo pueden contener letras, espacios, apóstrofes o guiones.";

const CEDULA_FIELD_ERROR =
  "Cédula inválida: use el prefijo V-, E- o J- seguido de 5 a 10 números (ej: V-12345678).";

const PHONE_FIELD_ERROR =
  "El Teléfono solo puede contener entre 7 y 15 números (sin letras).";

const docStatusColorFor = (docStatus) => {
  if (docStatus === "COMPLETO") return "#10b981";
  if (docStatus === "CRITICO") return "#ef4444";
  return "#f59e0b";
};

const extractHistoryField = (medicalHistory, key) => {
  const match = (medicalHistory || "").match(new RegExp(`\\[${key}:\\s*([^\\]]+)\\]`));
  return match ? match[1].trim().toUpperCase() : "";
};

const getDocBucket = (medicalHistory) => {
  const status = extractHistoryField(medicalHistory, "DOCS");
  return status === "COMPLETO" ? "COMPLETO" : status === "CRITICO" ? "CRITICO" : "PENDIENTE";
};

const VAULT_COLUMNS = "minmax(0, 1.8fr) minmax(0, 2fr) minmax(0, 1.1fr) minmax(0, 1.6fr) minmax(0, 80px)";

const DOC_BADGE = {
  COMPLETO: { label: "COMPLETO", mark: "✓", color: "#34d399", bg: "rgba(16, 185, 129, 0.1)", border: "rgba(16, 185, 129, 0.4)" },
  PENDIENTE: { label: "PENDIENTE", mark: "◷", color: "#fbbf24", bg: "rgba(245, 158, 11, 0.1)", border: "rgba(245, 158, 11, 0.4)" },
  CRITICO: { label: "CRÍTICO", mark: "!", color: "#f87171", bg: "rgba(248, 113, 113, 0.12)", border: "rgba(248, 113, 113, 0.4)" },
};

const getDocBadge = (docStatus) => DOC_BADGE[docStatus] || DOC_BADGE.PENDIENTE;

const STATUS_SKY = { color: "#38bdf8", bg: "rgba(14, 165, 233, 0.12)", border: "rgba(14, 165, 233, 0.3)" };
const STATUS_AMBER = { color: "#fbbf24", bg: "rgba(245, 158, 11, 0.12)", border: "rgba(245, 158, 11, 0.3)" };

const STATUS_TONE = {
  ACTIVO: STATUS_SKY,
  VACACIONES: STATUS_SKY,
  EGRESADO: STATUS_SKY,
  JUBILADO: STATUS_AMBER,
};

const getStatusTone = (status) => STATUS_TONE[status] || STATUS_SKY;

const SYS_STATUS_META = {
  on: { label: "Conectado", color: "#34d399", bg: "rgba(16, 185, 129, 0.12)", border: "rgba(16, 185, 129, 0.3)" },
  off: { label: "Sin conexión", color: "#f87171", bg: "rgba(239, 68, 68, 0.12)", border: "rgba(239, 68, 68, 0.3)" },
  check: { label: "Verificando...", color: "#fbbf24", bg: "rgba(245, 158, 11, 0.12)", border: "rgba(245, 158, 11, 0.3)" },
};

const ROLES_BADGE = {
  ADMIN: { color: "#93c5fd", bg: "rgba(0, 82, 204, 0.18)", border: "rgba(0, 82, 204, 0.55)" },
  GUEST: { color: "#cbd5e1", bg: "rgba(255, 255, 255, 0.06)", border: "rgba(255, 255, 255, 0.15)" },
};

const clampPreviewZoom = (value) => Math.min(Math.max(Math.round(value * 100) / 100, 0.5), 3);

const getPreviewUrl = (filePath) => {
  if (!filePath) return "";
  return filePath.startsWith("http") ? filePath : `/${filePath}`;
};

const getPreviewKind = (doc) => {
  const name = (doc?.file_name || "").toLowerCase();
  const path = (doc?.file_path || "").split("?")[0].toLowerCase();
  if (name.endsWith(".pdf") || path.endsWith(".pdf")) return "pdf";
  if (/\.(png|jpe?g|gif|webp|bmp|avif|svg)$/.test(name) || /\.(png|jpe?g|gif|webp|bmp|avif|svg)$/.test(path)) return "image";
  return "other";
};

// --- APP PRINCIPAL ---
const ALL_TABS_OPTIONS = [
  { id: "archive", label: "Digitalización" },
  { id: "pdf_scans", label: "Visor de Documentos" },
  { id: "stats", label: "Estadísticas" },
  { id: "settings", label: "Configuración" },
];
const ALL_WORK_STATUS_OPTIONS = ["ACTIVO", "EGRESADO", "SEGURO SOCIAL", "JUBILADO", "VACACIONES", "FALLECIDO"];

const getVisibleSections = (user) => {
  const sections = [
    { id: "archive", icon: <FolderArchive size={18} />, label: "Digitalización" },
    { id: "pdf_scans", icon: <FileText size={18} />, label: "Visor de Documentos" },
    { id: "stats", icon: <ChartColumn size={18} />, label: "Estadísticas" },
    ...(user?.role === "ADMIN" ? [{ id: "settings", icon: <Settings size={18} />, label: "Configuración" }] : [])
  ];
  if (user?.role === "GUEST" && Array.isArray(user?.permissions?.tabs)) {
    return sections.filter((tab) => user.permissions.tabs.includes(tab.id));
  }
  return sections;
};

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);

  const [activeTab, setActiveTab] = useState("archive");
  const [isGuestMode, setIsGuestMode] = useState(false);
  const [showGuestModeModal, setShowGuestModeModal] = useState(false);
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [resetUsername, setResetUsername] = useState("");
  const [pendingResetRequests, setPendingResetRequests] = useState([]);
  const [showNotificationPopup, setShowNotificationPopup] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [sidebarMobileOpen, setSidebarMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [userMenuPos, setUserMenuPos] = useState({ left: 14, bottom: 200 });
  const userMenuTriggerRef = useRef(null);

// Forzar pestaña autorizada para GUEST y evitar acceso residual
useEffect(() => {
  if (user?.role === "GUEST" && Array.isArray(user?.permissions?.tabs)) {
    const allowed = user.permissions.tabs;
    if (!allowed.includes(activeTab)) {
      if (allowed.includes("archive")) setActiveTab("archive");
      else if (allowed.includes("pdf_scans")) setActiveTab("pdf_scans");
      else if (allowed.includes("stats")) setActiveTab("stats");
      else setActiveTab(allowed[0] || "archive");
    }
  }
}, [user, activeTab]);
  const [workers, setWorkers] = useState([]);
  const [recordsLoaded, setRecordsLoaded] = useState(false); 
  const [searchQuery, setSearchQuery] = useState(""); 
  const [vaultPage, setVaultPage] = useState(1);

  const [zippingWorkerId, setZippingWorkerId] = useState(null);
  const [downloadMenu, setDownloadMenu] = useState(null);
  const [noteTip, setNoteTip] = useState(null);
  const noteCloseTimer = useRef(null);
  const [backupLoading, setBackupLoading] = useState(false);
  
  // FORMULARIO DIGITALIZACION
  const [editingWorkerId, setEditingWorkerId] = useState(null);
  const [isAutoRegistering, setIsAutoRegistering] = useState(false);
  const [theme, setTheme] = useState("dark"); // Fijo en 'dark' — toggle en beta, botón oculto temporalmente
  const [showPassword, setShowPassword] = useState(false);
  const [loginDateTime, setLoginDateTime] = useState(new Date());
  const [showWorkerModal, setShowWorkerModal] = useState(false);
  const autoRegisterInputRef = useRef(null);
  const docFileInputRef = useRef(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [cedula, setCedula] = useState(""); 
  const [cedulaPrefix, setCedulaPrefix] = useState("V"); 
  const [address, setAddress] = useState(""); 
  const [entryDate, setEntryDate] = useState("");
  const [phone, setPhone] = useState("");
  const [workEmail, setWorkEmail] = useState("");
  const [workCargo, setWorkCargo] = useState("");
  const [workStatus, setWorkStatus] = useState("ACTIVO");
  const [docStatus, setDocStatus] = useState("COMPLETO"); 
  const [archiveNotes, setArchiveNotes] = useState("");

  // MODAL ARCHIVOS
  const [showDocModal, setShowDocModal] = useState(false);
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [workerDocs, setWorkerDocs] = useState([]);
  const [fileUpload, setFileUpload] = useState(null);
  const [fileDesc, setFileDesc] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [scanAnalysisMode, setScanAnalysisMode] = useState("fast"); // Modo de análisis IA ("fast" | "full")

  const [systemUsers, setSystemUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [newUserName, setNewUserName] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState("GUEST");
  const [userSuccessMsg, setUserSuccessMsg] = useState("");
  const [editingUser, setEditingUser] = useState(null);
  const [editUserRole, setEditUserRole] = useState("GUEST");
  const [editUserTabs, setEditUserTabs] = useState([]);
  const [editUserWorkStatuses, setEditUserWorkStatuses] = useState([]);
  const [editUserName, setEditUserName] = useState("");
  const [editUserPassword, setEditUserPassword] = useState("");
  const [backupFormat, setBackupFormat] = useState("sql");
  const [systemStatus, setSystemStatus] = useState({ d1: "check", b2: "check" });

  const [visorSelectedId, setVisorSelectedId] = useState(null);
  const [visorDocs, setVisorDocs] = useState([]);
  const [visorLoading, setVisorLoading] = useState(false);
  const [visorSearch, setVisorSearch] = useState("");
  const visorItemRefs = useRef({});
  const visorRequestRef = useRef(0);

  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewZoom, setPreviewZoom] = useState(1);
  const [isPreviewFullscreen, setIsPreviewFullscreen] = useState(false);
  const previewPanelRef = useRef(null);
  const previewStageRef = useRef(null);
  const fullscreenExitAtRef = useRef(0);
  const panRef = useRef(null);

  const [showEditDocModal, setShowEditDocModal] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [editDocCategory, setEditDocCategory] = useState("");
  const [editDocFileName, setEditDocFileName] = useState("");
  const [editDocStatus, setEditDocStatus] = useState("");

    const [aiMessage, setAiMessage] = useState("");
  const [chatHistory, setChatHistory] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);

  // --- ESTADOS DE NOTIFICACIONES INTERNAS (REEMPLAZAN ALERTS NATIVOS) ---
  const [toast, setToast] = useState({ isOpen: false, message: "", type: "info" });
  const [confirm, setConfirm] = useState({ isOpen: false, title: "", message: "", onConfirm: null });

  // --- ESTADO LOCAL DE AUDITORÍA EN VIVO ---
  const [auditingWorkerId, setAuditingWorkerId] = useState(null);

  const showToast = (message, type = "info") => {
    setToast({ isOpen: true, message, type });
    setTimeout(() => {
      setToast(prev => ({ ...prev, isOpen: false }));
    }, 4000);
  };

  const triggerConfirm = (title, message, callback) => {
    setConfirm({ isOpen: true, title, message, onConfirm: () => { callback(); handleCloseConfirm(); } });
  };

  const handleCloseConfirm = () => {
    setConfirm({ isOpen: false, title: "", message: "", onConfirm: null });
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      axios.defaults.headers.common["Authorization"] = `Bearer ${token}`; // <-- Cabecera global de Axios (fix 401)
      fetchUserProfile(token);
    }
  }, []);

  // Reloj institucional (actualiza cada minuto)
  useEffect(() => {
    const interval = setInterval(() => setLoginDateTime(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleSidebarKeys = (event) => {
      if (!user) return;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName)) return;
      if (document.querySelector(".glass-select-menu")) return;
      if (activeTab === "pdf_scans" && event.target && event.target.closest && event.target.closest(".split-layout")) return;
      if (previewDoc || showWorkerModal || showDocModal || showEditDocModal || confirm.isOpen || showGuestModeModal || showResetPasswordModal || showNotificationPopup || userMenuOpen) return;
      if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        const sections = getVisibleSections(user);
        if (sections.length === 0) return;
        const currentIndex = sections.findIndex((section) => section.id === activeTab);
        const nextIndex = event.key === "ArrowDown"
          ? (currentIndex + 1) % sections.length
          : (currentIndex - 1 + sections.length) % sections.length;
        setActiveTab(sections[nextIndex].id);
        setSidebarMobileOpen(false);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        setSidebarExpanded(false);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setSidebarExpanded(true);
      }
    };
    window.addEventListener("keydown", handleSidebarKeys);
    return () => window.removeEventListener("keydown", handleSidebarKeys);
  }, [user, activeTab, previewDoc, showWorkerModal, showDocModal, showEditDocModal, confirm.isOpen, showGuestModeModal, showResetPasswordModal, showNotificationPopup, userMenuOpen]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const handleOutside = (event) => {
      const trigger = userMenuTriggerRef.current;
      const menu = document.querySelector(".user-menu-popover");
      if (trigger && trigger.contains(event.target)) return;
      if (menu && menu.contains(event.target)) return;
      setUserMenuOpen(false);
    };
    const handleEscape = (event) => {
      if (event.key === "Escape") setUserMenuOpen(false);
    };
    const handleReflow = () => positionUserMenu();
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    window.addEventListener("resize", handleReflow);
    window.addEventListener("scroll", handleReflow, true);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
      window.removeEventListener("resize", handleReflow);
      window.removeEventListener("scroll", handleReflow, true);
    };
  }, [userMenuOpen]);

  // EFECTO CORE DE CARGA DE DATOS
  useEffect(() => {
    if (user) {
      fetchSystemUsers();
      fetchWorkers();
      if (activeTab === "pdf_scans" && visorSelectedId) {
        fetchVisorDocs(visorSelectedId);
      }
    }
  }, [user, activeTab]);

  const handleLogin = async (e) => {
    e.preventDefault(); setError(""); setLoading(true);
    const params = new URLSearchParams();
    params.append("username", email); params.append("password", password);
    try {
      const response = await axios.post("/auth/login", params, { headers: { "Content-Type": "application/x-www-form-urlencoded" }});
      localStorage.setItem("token", response.data.access_token);
      axios.defaults.headers.common["Authorization"] = `Bearer ${response.data.access_token}`; // <-- Cabecera global de Axios (fix 401)
      const profile = await fetchUserProfile(response.data.access_token);
      if (profile) {
        showToast(profile.role === "ADMIN" ? "Sesión iniciada como Administrador" : "Sesión iniciada como Guest", "success");
      }
    } catch (err) { setError("Credenciales incorrectas."); } finally { setLoading(false); }
  };

  const fetchUserProfile = async (token) => {
    try {
      const response = await axios.get("/users/me", { headers: { Authorization: `Bearer ${token}` }});
      setUser(response.data);
      if (response.data?.role === "GUEST") {
        setIsGuestMode(true);
        setShowGuestModeModal(true);
        if (Array.isArray(response.data?.permissions?.tabs)) {
          const allowed = response.data.permissions.tabs;
          if (allowed.includes("archive")) setActiveTab("archive");
          else if (allowed.includes("pdf_scans")) setActiveTab("pdf_scans");
          else if (allowed.includes("stats")) setActiveTab("stats");
          else setActiveTab(allowed[0] || "archive");
        }
      } else {
        setIsGuestMode(false);
        setShowGuestModeModal(false);
      }
      return response.data;
    } catch (err) { handleLogout(); return null; }
  };

  const handleToggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    delete axios.defaults.headers.common["Authorization"]; // <-- Limpieza de cabecera global (fix 401)
    setUser(null); setWorkers([]); setRecordsLoaded(false); setChatHistory([]); setEmail(""); setPassword("");
    setShowNotificationPopup(false);
    setUserMenuOpen(false);
    handleCancelEdit(); handleCloseDocs();
  };

  const handleLogoutRequest = () => {
    triggerConfirm("Cerrar Sesión", "¿Está seguro de cerrar sesión?", () => {
      handleLogout();
      showToast("Sesión cerrada", "info");
    });
  };

  const positionUserMenu = () => {
    const el = userMenuTriggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setUserMenuPos({ left: rect.left, bottom: window.innerHeight - rect.top + 8 });
  };

  const openUserMenu = () => {
    positionUserMenu();
    setUserMenuOpen(true);
  };

  const closeUserMenu = () => setUserMenuOpen(false);

  // GESTIÓN DE USUARIOS
  const fetchSystemUsers = async () => {
    setUsersLoading(true);
    try {
      const res = await axios.get("/users", { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }});
      let users = res.data;
      // Sort: ADMIN roles always appear first, then GUESTs
      // Within each role group, sort by is_active (active first) then by username
      users.sort((a, b) => {
        const aIsAdmin = a.role === "ADMIN";
        const bIsAdmin = b.role === "ADMIN";
        if (aIsAdmin && !bIsAdmin) return -1; // a (ADMIN) goes before b (GUEST)
        if (!aIsAdmin && bIsAdmin) return 1;  // b (ADMIN) goes before a (GUEST)
        // Same category: sort by active status (active first)
        const aActive = a.is_active === true ? 1 : 0;
        const bActive = b.is_active === true ? 1 : 0;
        if (aActive !== bActive) return bActive - aActive; // active first
        // Finally by username alphabetical
        const aName = (a.username || "").toString();
        const bName = (b.username || "").toString();
        return aName.localeCompare(bName);
      });
      setSystemUsers(users);
    } catch (err) { console.error(err); } finally { setUsersLoading(false); }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!newUserName || !newUserPassword) return showToast("Faltan credenciales del nuevo usuario.", "warning");
    try {
      await axios.post("/users", { username: newUserName, password: newUserPassword, role: newUserRole });
      setUserSuccessMsg(`Usuario "${newUserName}" creado exitosamente.`);
      setTimeout(() => setUserSuccessMsg(""), 4000);
      setNewUserName(""); setNewUserPassword("");
      fetchSystemUsers();
    } catch (err) { showToast(err.response?.data?.detail || "Error al crear usuario.", "error"); }
  };

  const handleDeleteUser = async (userId) => {
    if(userId === user.id) return showToast("No puedes eliminar tu propia sesión activa.", "warning");
    triggerConfirm(
      "Eliminar Acceso de Usuario",
      "¿Confirma la eliminación permanente de este usuario? Perderá acceso inmediato al sistema.",
      async () => {
        try {
          await axios.delete(`/users/${userId}`, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }});
          showToast("Usuario eliminado correctamente.", "success");
          fetchSystemUsers();
        } catch(err) { showToast("Error al eliminar el usuario.", "error"); }
      }
    );
  };

  const handleOpenEditUser = (su) => {
    setEditingUser(su);
    setEditUserRole(su.role || "GUEST");
    setEditUserTabs(Array.isArray(su.permissions?.tabs) ? su.permissions.tabs : ALL_TABS_OPTIONS.map(t => t.id));
    setEditUserWorkStatuses(Array.isArray(su.permissions?.allowed_work_statuses) ? su.permissions.allowed_work_statuses : ALL_WORK_STATUS_OPTIONS);
    setEditUserName(su.username || "");
    setEditUserPassword("");
  };

  const handleCloseEditUser = () => {
    setEditingUser(null); setEditUserRole("GUEST"); setEditUserTabs([]); setEditUserWorkStatuses([]);
    setEditUserName(""); setEditUserPassword("");
  };

  const toggleEditUserTab = (tabId) => {
    setEditUserTabs(prev => prev.includes(tabId) ? prev.filter(t => t !== tabId) : [...prev, tabId]);
  };

  const toggleEditUserWorkStatus = (status) => {
    setEditUserWorkStatuses(prev => prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status]);
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    if (!editUserName.trim()) return showToast("El nombre de usuario no puede estar vacío.", "warning");
    try {
      const payload = {
        username: editUserName.trim(),
        role: editUserRole,
        permissions: editUserRole === "GUEST" ? { tabs: editUserTabs, allowed_work_statuses: editUserWorkStatuses } : null
      };
      if (editUserPassword) payload.password = editUserPassword;
      const res = await axios.put(`/users/${editingUser.id}`, payload, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
      if (user?.id === editingUser.id) {
        setUser(res.data);
      }
      setUserSuccessMsg("Usuario actualizado exitosamente.");
      setTimeout(() => setUserSuccessMsg(""), 4000);
      fetchSystemUsers();
      handleCloseEditUser();
    } catch (err) {
      showToast("Error al actualizar el usuario.", "error");
    }
  };

  const checkSystemStatus = async () => {
    setSystemStatus({ d1: "check", b2: "check" });
    try {
      const res = await axios.get("/admin/health", { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
      setSystemStatus({ d1: res.data.d1 === "ok" ? "on" : "off", b2: res.data.b2 === "ok" ? "on" : "off" });
    } catch (err) {
      setSystemStatus({ d1: "off", b2: "off" });
    }
  };

  useEffect(() => {
    if (activeTab === "settings" && user?.role === "ADMIN") {
      fetchSystemUsers();
      checkSystemStatus();
    }
  }, [activeTab, user?.role]);

  // EXPEDIENTES (BÓVEDA DIGITAL)
  const fetchWorkers = async () => {
    const token = localStorage.getItem("token");
    try {
      const response = await axios.get("/workers", { headers: { Authorization: `Bearer ${token}` }});
      setWorkers(response.data); setRecordsLoaded(true); 
    } catch (err) { showToast("Error al cargar los registros desde el servidor.", "error"); }
  };

  const handleDigitalize = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    const formattedNotes = `[ESTADO: ${workStatus}] [DOCS: ${docStatus}] - ${archiveNotes}`;

    const cleanFirstName = String(firstName).trim();
    const cleanLastName = String(lastName).trim();
    const combinedCedula = `${cedulaPrefix}-${cedula}`;
    const cleanPhone = String(phone).trim();
    const nameOk = (value) => value.length > 0 && value.length <= 80 && NAME_TEST_PATTERN.test(value);
    const cedulaOk = /^(V|E|J)-\d{5,10}$/.test(combinedCedula);
    const phoneOk = cleanPhone === "" || /^\d{7,15}$/.test(cleanPhone);

    if (!nameOk(cleanFirstName) || !nameOk(cleanLastName)) { showToast(NAME_FIELD_ERROR, "error"); return; }
    if (!cedulaOk) { showToast(CEDULA_FIELD_ERROR, "error"); return; }
    if (!phoneOk) { showToast(PHONE_FIELD_ERROR, "error"); return; }
    if (!entryDate) { showToast("La Fecha de Ingreso es obligatoria.", "error"); return; }

    const workerData = {
      first_name: cleanFirstName, last_name: cleanLastName, cedula: combinedCedula, address,
      birth_date: entryDate, phone: cleanPhone || null, email: workEmail || null, cargo: workCargo || null, medical_history: formattedNotes,
    };

    try {
      if (editingWorkerId) {
        await axios.put(`/workers/${editingWorkerId}`, workerData, { headers: { Authorization: `Bearer ${token}` }});
        showToast("Expediente modificado con éxito.", "success");
      } else {
        await axios.post("/workers", workerData, { headers: { Authorization: `Bearer ${token}` }});
        showToast("Expediente digitalizado y guardado con éxito.", "success");
      }
      handleCancelEdit(); setShowWorkerModal(false); if (recordsLoaded) fetchWorkers();
    } catch (err) { showToast("Error al procesar el expediente. Cédula duplicada o campos inválidos.", "error"); }
  };

  // Auto-registro: crea expediente + primer documento desde un solo PDF
  const handleAutoRegisterWorker = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIsAutoRegistering(true);
    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("file", file);

    try {
      await axios.post("/workers/auto-register", formData, { headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" }});
      showToast("Expediente y documento registrados automáticamente con IA.", "success");
      if (recordsLoaded) fetchWorkers();
    } catch (err) {
      showToast("Error al auto-registrar el expediente con IA.", "error");
    } finally {
      setIsAutoRegistering(false);
      if (autoRegisterInputRef.current) autoRegisterInputRef.current.value = "";
    }
  };

  const handleSelectEdit = (worker) => {
    setEditingWorkerId(worker.id); setFirstName(worker.first_name); setLastName(worker.last_name);
    const parsedCedula = parseStoredCedula(worker.cedula);
    setCedulaPrefix(parsedCedula.prefix); setCedula(parsedCedula.digits);
    setAddress(worker.address || "");
    setEntryDate(worker.birth_date); setPhone(sanitizeDigitsInput(worker.phone || "", 15)); setWorkEmail(worker.email || "");
    setWorkCargo(worker.cargo || "");
    
    const matches = worker.medical_history ? worker.medical_history.match(/^\[ESTADO: (.*?)\] \[DOCS: (.*?)\] - (.*)$/) : null;
    const oldMatches = worker.medical_history ? worker.medical_history.match(/^\[ESTADO: (.*?)\] - (.*)$/) : null;

    if (matches) { setWorkStatus(matches[1]); setDocStatus(matches[2]); setArchiveNotes(matches[3]); }
    else if (oldMatches) { setWorkStatus(oldMatches[1]); setDocStatus("PENDIENTE"); setArchiveNotes(oldMatches[2]); }
    else { setWorkStatus("ACTIVO"); setDocStatus("PENDIENTE"); setArchiveNotes(worker.medical_history || ""); }
    setShowWorkerModal(true);
  };

  const handleOpenNewWorker = () => {
    handleCancelEdit();
    setShowWorkerModal(true);
  };

  const handleCancelEdit = () => {
    setEditingWorkerId(null); setFirstName(""); setLastName(""); setCedula(""); setCedulaPrefix("V"); setAddress("");
    setEntryDate(""); setPhone(""); setWorkEmail(""); setWorkCargo(""); setWorkStatus("ACTIVO"); setDocStatus("COMPLETO"); setArchiveNotes("");
  };

  const handleDeleteWorker = async (workerId) => {
    triggerConfirm(
      "Eliminar Expediente",
      "¿Está seguro de eliminar permanentemente este expediente? Esta acción es irreversible.",
      async () => {
        try { 
          await axios.delete(`/workers/${workerId}`, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }}); 
          showToast("Expediente eliminado de la base de datos.", "success");
          fetchWorkers(); 
        } catch (err) { showToast("Error al intentar eliminar el expediente.", "error"); }
      }
    );
  };

  // --- AUDITORÍA CON IA (BÓVEDA DIGITAL) ---
  const handleAuditWorker = async (workerId) => {
    const token = localStorage.getItem("token");
    setAuditingWorkerId(workerId);
    try {
      const res = await axios.post(`/workers/${workerId}/audit`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Actualizamos únicamente la tarjeta afectada
      setWorkers(prev => prev.map(w => w.id === workerId ? res.data : w));
      showToast("Auditoría de IA completada y estado de carpeta actualizado.", "success");
    } catch (err) {
      showToast("Error al ejecutar auditoría automática en el servidor.", "error");
    } finally {
      setAuditingWorkerId(null);
    }
  };

  // ARCHIVOS INDIVIDUALES POR TRABAJADOR
  const handleOpenDocs = (worker) => { setSelectedWorker(worker); setShowDocModal(true); fetchWorkerDocs(worker.id); };
  const handleCloseDocs = () => { setShowDocModal(false); setSelectedWorker(null); setWorkerDocs([]); setFileUpload(null); setFileDesc(""); };

  const getDownloadMenuAnchor = () => {
    const candidates = document.querySelectorAll('button[data-download-menu][aria-expanded="true"]');
    for (const candidate of candidates) {
      if (candidate.offsetParent !== null) return candidate;
    }
    return candidates[0] || null;
  };

  const computeDownloadMenuPos = (anchor) => {
    const root = anchor.closest("[data-vault-root]");
    if (!root) return null;
    const anchorRect = anchor.getBoundingClientRect();
    const rootRect = root.getBoundingClientRect();
    const itemCount = user?.role === "ADMIN" ? 7 : 4;
    const sepCount = user?.role === "ADMIN" ? 2 : 1;
    const estimatedHeight = 36 + itemCount * 33 + sepCount * 8;
    const panel = document.querySelector("div[data-download-menu]");
    const menuHeight = panel ? panel.getBoundingClientRect().height : estimatedHeight;
    const spaceBelow = window.innerHeight - anchorRect.bottom;
    const spaceAbove = anchorRect.top;
    const upward = spaceBelow < menuHeight + 12 && spaceAbove > spaceBelow;
    const top = upward ? anchorRect.top - rootRect.top - 6 - menuHeight : anchorRect.bottom - rootRect.top + 6;
    const right = Math.max(8, rootRect.right - anchorRect.right);
    return { top, right, upward };
  };

  const toggleDownloadMenu = (worker, event) => {
    if (downloadMenu && downloadMenu.id === worker.id) {
      setDownloadMenu(null);
      return;
    }
    const pos = computeDownloadMenuPos(event.currentTarget);
    if (pos) setDownloadMenu({ id: worker.id, ...pos });
  };

  useLayoutEffect(() => {
    if (!downloadMenu) return;
    const closeOnOutside = (event) => {
      if (event.target && typeof event.target.closest === "function" && event.target.closest("[data-download-menu]")) return;
      setDownloadMenu(null);
    };
    const closeOnEscape = (event) => { if (event.key === "Escape") setDownloadMenu(null); };
    const repositionOnScroll = () => {
      setDownloadMenu((prev) => {
        if (!prev) return prev;
        const anchor = getDownloadMenuAnchor();
        if (!anchor) return prev;
        const root = anchor.closest("[data-vault-root]");
        if (!root) return prev;
        const anchorRect = anchor.getBoundingClientRect();
        const rootRect = root.getBoundingClientRect();
        if (anchorRect.bottom < rootRect.top + 2 || anchorRect.top > rootRect.bottom - 2) return null;
        const next = computeDownloadMenuPos(anchor);
        if (!next) return prev;
        if (next.top === prev.top && next.right === prev.right && next.upward === prev.upward) return prev;
        return { ...prev, ...next };
      });
    };
    document.addEventListener("click", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("scroll", repositionOnScroll, true);
    repositionOnScroll();
    return () => {
      document.removeEventListener("click", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("scroll", repositionOnScroll, true);
    };
  }, [downloadMenu]);

  const openNoteTip = (worker, noteText, event) => {
    if (noteCloseTimer.current) { clearTimeout(noteCloseTimer.current); noteCloseTimer.current = null; }
    const anchor = event.currentTarget;
    const root = anchor.closest("[data-vault-root]");
    const anchorRect = anchor.getBoundingClientRect();
    const rootRect = root ? root.getBoundingClientRect() : null;
    if (!rootRect) return;
    const maxLeft = Math.max(8, rootRect.width - 300);
    setNoteTip({
      id: worker.id,
      text: noteText,
      top: anchorRect.bottom - rootRect.top + 6,
      left: Math.min(Math.max(8, anchorRect.left - rootRect.left), maxLeft),
      anchorTop: anchorRect.top,
      anchorBottom: anchorRect.bottom,
      rootTop: rootRect.top,
    });
  };

  const scheduleNoteClose = () => {
    if (noteCloseTimer.current) clearTimeout(noteCloseTimer.current);
    noteCloseTimer.current = setTimeout(() => setNoteTip(null), 160);
  };

  const cancelNoteClose = () => {
    if (noteCloseTimer.current) { clearTimeout(noteCloseTimer.current); noteCloseTimer.current = null; }
  };

  useLayoutEffect(() => {
    if (!noteTip) return;
    const tip = document.querySelector("[data-note-tip]");
    if (!tip) return;
    const tipHeight = tip.getBoundingClientRect().height;
    const spaceBelow = window.innerHeight - noteTip.anchorBottom;
    const spaceAbove = noteTip.anchorTop;
    const upward = spaceBelow < tipHeight + 14 && spaceAbove > spaceBelow;
    const nextTop = upward
      ? noteTip.anchorTop - noteTip.rootTop - 6 - tipHeight
      : noteTip.anchorBottom - noteTip.rootTop + 6;
    if (nextTop === noteTip.top) return;
    setNoteTip((prev) => (prev && prev.top === nextTop ? prev : { ...prev, top: nextTop }));
  }, [noteTip]);

  useEffect(() => {
    if (!noteTip) return;
    const closeOnScroll = () => setNoteTip(null);
    const closeOnEscape = (event) => { if (event.key === "Escape") setNoteTip(null); };
    window.addEventListener("scroll", closeOnScroll, true);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("scroll", closeOnScroll, true);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [noteTip]);

  useEffect(() => () => { if (noteCloseTimer.current) clearTimeout(noteCloseTimer.current); }, []);

  const handleOpenPreview = (doc) => { setPreviewDoc(doc); setPreviewZoom(1); };

  const exitPreviewFullscreen = () => {
    const active = document.fullscreenElement || document.webkitFullscreenElement;
    if (!active) return;
    if (typeof document.exitFullscreen === "function") {
      const result = document.exitFullscreen();
      if (result && typeof result.catch === "function") result.catch(() => {});
    } else if (typeof document.webkitExitFullscreen === "function") {
      document.webkitExitFullscreen();
    }
  };

  const handleClosePreview = () => {
    panRef.current = null;
    exitPreviewFullscreen();
    setPreviewDoc(null);
    setPreviewZoom(1);
  };

  const handlePreviewZoom = (step) => { setPreviewZoom((z) => clampPreviewZoom(z + step)); };

  const scrollPreviewStage = (dirX, dirY) => {
    const stage = previewStageRef.current;
    if (!stage) return;
    const stepX = Math.max(60, Math.round(stage.clientWidth * 0.3));
    const stepY = Math.max(60, Math.round(stage.clientHeight * 0.3));
    stage.scrollLeft += dirX * stepX;
    stage.scrollTop += dirY * stepY;
  };

  const handleStagePointerDown = (e) => {
    if (previewKind !== "image" || e.pointerType !== "mouse" || e.button !== 0) return;
    const stage = previewStageRef.current;
    if (!stage) return;
    e.preventDefault();
    panRef.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, left: stage.scrollLeft, top: stage.scrollTop };
    stage.classList.add("is-panning");
    if (typeof stage.setPointerCapture === "function") stage.setPointerCapture(e.pointerId);
  };

  const handleStagePointerMove = (e) => {
    const pan = panRef.current;
    if (!pan || pan.pointerId !== e.pointerId) return;
    const stage = previewStageRef.current;
    if (!stage) return;
    stage.scrollLeft = pan.left - (e.clientX - pan.x);
    stage.scrollTop = pan.top - (e.clientY - pan.y);
  };

  const handleStagePointerUp = (e) => {
    const pan = panRef.current;
    if (!pan || pan.pointerId !== e.pointerId) return;
    panRef.current = null;
    const stage = previewStageRef.current;
    if (!stage) return;
    stage.classList.remove("is-panning");
    if (typeof stage.releasePointerCapture === "function" && stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
  };

  const handleToggleFullscreen = () => {
    const panel = previewPanelRef.current;
    if (!panel) return;
    const active = document.fullscreenElement || document.webkitFullscreenElement;
    if (active) { exitPreviewFullscreen(); return; }
    const request = panel.requestFullscreen || panel.webkitRequestFullscreen;
    if (typeof request !== "function") return;
    try {
      const result = request.call(panel);
      if (result && typeof result.catch === "function") result.catch(() => {});
    } catch (err) {
      setIsPreviewFullscreen(false);
    }
  };

  const handlePreviewKeyDown = (e) => {
    if (e.key === "Escape") {
      const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      const justExited = Date.now() - fullscreenExitAtRef.current < 500;
      e.stopPropagation();
      if (active) exitPreviewFullscreen();
      else if (!justExited) handleClosePreview();
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      handlePreviewZoom(0.25);
    } else if (e.key === "-" || e.key === "_") {
      e.preventDefault();
      handlePreviewZoom(-0.25);
    } else if (e.key === "0") {
      e.preventDefault();
      setPreviewZoom(1);
    } else if (e.key && e.key.startsWith("Arrow")) {
      e.preventDefault();
      const stepX = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      const stepY = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
      scrollPreviewStage(stepX, stepY);
    } else if (e.key === "f" || e.key === "F") {
      e.preventDefault();
      handleToggleFullscreen();
    }
  };

  useEffect(() => {
    const syncFullscreen = () => {
      const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      setIsPreviewFullscreen(active);
      if (active) {
        if (previewPanelRef.current) previewPanelRef.current.focus();
      } else {
        fullscreenExitAtRef.current = Date.now();
      }
    };
    document.addEventListener("fullscreenchange", syncFullscreen);
    document.addEventListener("webkitfullscreenchange", syncFullscreen);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen);
      document.removeEventListener("webkitfullscreenchange", syncFullscreen);
    };
  }, []);

  useEffect(() => {
    if (!previewDoc) return;
    if (previewPanelRef.current) previewPanelRef.current.focus();
    const stage = previewStageRef.current;
    if (!stage) return;
    const onWheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setPreviewZoom((z) => clampPreviewZoom(z + (e.deltaY < 0 ? 0.15 : -0.15)));
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [previewDoc]);

  // Navegación con flechas ↑/↓ entre los campos del formulario "Ingreso de Carpeta"
  const handleIngresoArrowNav = (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const field = e.target;
    const tag = field.tagName;
    if (tag === "SELECT") {
      let pickerOpen = false;
      try { pickerOpen = field.matches(":open"); } catch (err) { pickerOpen = false; }
      if (pickerOpen) return;
    }
    if (tag === "TEXTAREA") {
      const value = field.value || "";
      const caret = field.selectionStart == null ? value.length : field.selectionStart;
      const currentLine = value.slice(0, caret).split("\n").length;
      const totalLines = value.split("\n").length;
      if (e.key === "ArrowUp" && currentLine > 1) return;
      if (e.key === "ArrowDown" && currentLine < totalLines) return;
    }
    const form = e.currentTarget;
    const fields = Array.from(form.querySelectorAll("input, select, textarea, button"))
      .filter((el) => !el.disabled && el.offsetParent !== null);
    const index = fields.indexOf(field);
    if (index === -1) return;
    const next = e.key === "ArrowDown" ? index + 1 : index - 1;
    if (next < 0 || next >= fields.length) return;
    e.preventDefault();
    const target = fields[next];
    target.focus();
    const selectable = target.tagName === "TEXTAREA" ||
      (target.tagName === "INPUT" && ["text", "search", "url", "tel", "password", "email"].includes(target.type));
    if (selectable && typeof target.select === "function") target.select();
  };
  const fetchWorkerDocs = async (workerId) => {
    try { const res = await axios.get(`/workers/${workerId}/documents`, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }); setWorkerDocs(res.data); } catch (err) {}
  };

  // Elimina el documento permanentemente (disco + BD)
  const handleDeleteDocument = (documentId) => {
    triggerConfirm(
      "Eliminar Documento",
      "¿Confirma la eliminación permanente de este documento? Esta acción borrará el archivo del disco del servidor y no se puede deshacer.",
      async () => {
        try {
          await axios.delete(`/documents/${documentId}`, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
          showToast("Documento eliminado permanentemente.", "success");
          if (selectedWorker) fetchWorkerDocs(selectedWorker.id);
        } catch (err) {
          showToast("Error al eliminar el documento del servidor.", "error");
        }
      }
    );
  };

  const handleUploadDoc = async (e) => {
    e.preventDefault(); if (!fileUpload) return showToast("Selecciona un archivo escaneado primero.", "warning");
    setIsUploading(true);
    const token = localStorage.getItem("token");

    const formData = new FormData();
    formData.append("file", fileUpload);

    try {
      const res = await axios.post(`/workers/${selectedWorker.id}/documents/auto?mode=${scanAnalysisMode}`, formData, { headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" }});
      setWorkerDocs(prev => [res.data, ...prev]);
      setFileUpload(null); setFileDesc(""); e.target.reset();
      showToast(`Documento clasificado por IA como: ${res.data.category || "Otros"}.`, "success");
    } catch (err) { showToast(err.response?.data?.detail || "Error al procesar el archivo.", "error"); } finally { setIsUploading(false); }
  };

  const fetchVisorDocs = async (workerId) => {
    const token = localStorage.getItem("token");
    const requestId = ++visorRequestRef.current;
    setVisorLoading(true);
    try {
      const res = await axios.get(`/workers/${workerId}/documents`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (requestId !== visorRequestRef.current) return;
      setVisorDocs(res.data);
    } catch (err) {
      if (requestId !== visorRequestRef.current) return;
      showToast("Error al cargar los documentos del expediente.", "error");
      setVisorDocs([]);
    } finally {
      if (requestId === visorRequestRef.current) setVisorLoading(false);
    }
  };

  const handleSelectVisorWorker = (worker) => {
    setVisorSelectedId(worker.id);
    setVisorDocs([]);
    fetchVisorDocs(worker.id);
  };

  const visorFocusItem = (worker) => {
    const element = visorItemRefs.current[worker.id];
    if (!element) return;
    element.focus();
    element.scrollIntoView({ block: "nearest" });
  };

  const visorSelectIndex = (index) => {
    const list = visorFilteredWorkers;
    if (list.length === 0) return;
    const clamped = Math.min(Math.max(index, 0), list.length - 1);
    const target = list[clamped];
    if (target.id !== visorSelectedId) handleSelectVisorWorker(target);
    visorFocusItem(target);
  };

  const visorMoveSelection = (step) => {
    const list = visorFilteredWorkers;
    if (list.length === 0) return;
    const currentIndex = list.findIndex((w) => w.id === visorSelectedId);
    if (currentIndex === -1) {
      visorSelectIndex(step > 0 ? 0 : list.length - 1);
      return;
    }
    visorSelectIndex(currentIndex + step);
  };

  const handleVisorKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      visorMoveSelection(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      visorMoveSelection(-1);
    } else if (e.target.tagName !== "INPUT" && e.key === "Home") {
      e.preventDefault();
      visorSelectIndex(0);
    } else if (e.target.tagName !== "INPUT" && e.key === "End") {
      e.preventDefault();
      visorSelectIndex(visorFilteredWorkers.length - 1);
    }
  };

  const handleOpenEditDoc = (doc) => {
    setEditingDoc(doc);
    setEditDocCategory(doc.category || "");
    setEditDocFileName(doc.file_name || "");
    setEditDocStatus(doc.document_status || "");
    setShowEditDocModal(true);
  };

  const handleCloseEditDoc = () => {
    setShowEditDocModal(false); setEditingDoc(null); setEditDocCategory(""); setEditDocFileName(""); setEditDocStatus("");
  };

  const handleUpdateDocument = async (e) => {
    e.preventDefault();
    if (!editingDoc) return;
    try {
      await axios.put(`/documents/${editingDoc.id}`, {
        category: editDocCategory,
        file_name: editDocFileName,
        document_status: editDocStatus
      }, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
      showToast("Documento modificado con éxito.", "success");
      if (visorSelectedId) fetchVisorDocs(visorSelectedId);
      handleCloseEditDoc();
    } catch (err) {
      showToast("Error al modificar la metadata del documento.", "error");
    }
  };

  const handleDeleteGlobalDocument = (documentId) => {
    triggerConfirm(
      "Eliminar Documento",
      "¿Confirma la eliminación permanente de este documento? Esta acción borrará el archivo del disco del servidor y no se puede deshacer.",
      async () => {
        try {
          await axios.delete(`/documents/${documentId}`, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
          showToast("Documento eliminado permanentemente.", "success");
          if (visorSelectedId) fetchVisorDocs(visorSelectedId);
        } catch (err) {
          showToast("Error al eliminar el documento del servidor.", "error");
        }
      }
    );
  };

  const handleExportBackup = async () => {
    if (backupLoading) return;
    setBackupLoading(true);
    const fmt = backupFormat === "json" ? "json" : "sql";
    try {
      const res = await axios.get(`/admin/backup?format=${fmt}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        responseType: "text"
      });
      const blob = new Blob([res.data], { type: fmt === "json" ? "application/json;charset=utf-8" : "application/sql;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `respaldo_sad_th_${new Date().toISOString().slice(0, 10)}.${fmt}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      showToast(`Respaldo ${fmt.toUpperCase()} de la base de datos exportado correctamente.`, "success");
    } catch (err) {
      showToast(err.response?.data?.detail || "Error al exportar el respaldo de la base de datos.", "error");
    } finally {
      setBackupLoading(false);
    }
  };

  const handlePrintCard = (worker) => {
    const { workStatus, docStatus, notes } = parseWorkerHistory(worker.medical_history);
    const emittedAt = new Date().toLocaleDateString();
    const printWindow = window.open("", "_blank");

    printWindow.document.write(`
      <!doctype html>
      <html lang="es">
        <head>
          <meta charset="utf-8" />
          <title>Ficha - ${escapeHtml(worker.first_name)} ${escapeHtml(worker.last_name)}</title>
          <style>
            @page { margin: 10mm; }
            * { box-sizing: border-box; }
            body { margin: 0; padding: 18px; background: #fff; color: #1e293b; font-family: Helvetica, Arial, sans-serif; }
            .doc-header { display: flex; justify-content: space-between; align-items: center; background: #0d9488; color: #fff; padding: 13px 18px; border-bottom: 3px solid #14b8a6; }
            .doc-brand { font-size: 15px; font-weight: 700; letter-spacing: 0.4px; }
            .doc-org { font-size: 9px; text-transform: uppercase; letter-spacing: 1px; text-align: right; line-height: 1.5; }
            .doc-title-row { display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; margin: 26px 0 4px; }
            .doc-title { margin: 0; font-size: 20px; font-weight: 700; color: #1e293b; }
            .doc-date { font-size: 11px; color: #94a3b8; white-space: nowrap; }
            .section-title { margin: 20px 0 10px; padding: 6px 10px; background: #f1f5f9; color: #0d9488; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; }
            .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 26px; padding: 0 4px; }
            .field .label { display: block; font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; margin-bottom: 2px; }
            .field .value { font-size: 13.5px; font-weight: 600; color: #334155; word-break: break-word; }
            .value.teal { color: #0d9488; }
            .full { grid-column: 1 / -1; }
            .notes { margin-top: 16px; padding: 12px 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; }
            .notes h4 { margin: 0 0 6px; font-size: 12px; color: #1e293b; }
            .notes p { margin: 0; font-size: 12.5px; line-height: 1.55; color: #475569; white-space: pre-wrap; }
            .signatures { display: flex; justify-content: space-between; gap: 40px; margin-top: 58px; }
            .signature { flex: 1; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #94a3b8; padding-top: 7px; }
            .doc-footer { margin-top: 26px; padding-top: 10px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 9px; color: #94a3b8; }
          </style>
        </head>
        <body>
          <div class="doc-header">
            <span class="doc-brand">SAD-TH | SISTEMA DE ARCHIVO DIGITAL</span>
            <span class="doc-org">Hospital General del Sur<br />Talento Humano</span>
          </div>

          <div class="doc-title-row">
            <h1 class="doc-title">FICHA INDIVIDUAL DEL TRABAJADOR</h1>
            <span class="doc-date">Fecha de Emisión: ${emittedAt}</span>
          </div>

          <div class="section-title">1. Datos de Identidad y Registro</div>
          <div class="grid">
            <div class="field"><span class="label">Nombres del Empleado</span><span class="value">${escapeHtml(worker.first_name)}</span></div>
            <div class="field"><span class="label">Apellidos del Empleado</span><span class="value">${escapeHtml(worker.last_name)}</span></div>
            <div class="field"><span class="label">Cédula de Identidad</span><span class="value teal">${escapeHtml(worker.cedula)}</span></div>
            <div class="field"><span class="label">Cargo / Posición</span><span class="value">${escapeHtml(worker.cargo || "No especificado")}</span></div>
          </div>

          <div class="section-title">2. Información de Contacto y Ubicación</div>
          <div class="grid">
            <div class="field"><span class="label">Teléfono Celular</span><span class="value">${escapeHtml(worker.phone || "No registrado")}</span></div>
            <div class="field"><span class="label">Correo Electrónico</span><span class="value">${escapeHtml(worker.email || "No registrado")}</span></div>
            <div class="field full"><span class="label">Dirección de Habitación</span><span class="value">${escapeHtml(worker.address || "No registrada")}</span></div>
          </div>

          <div class="section-title">3. Estatus de Expediente y Control Físico</div>
          <div class="grid">
            <div class="field"><span class="label">Fecha de Ingreso</span><span class="value">${escapeHtml(formatDate(worker.birth_date))}</span></div>
            <div class="field"><span class="label">Estatus Laboral</span><span class="value">${escapeHtml(workStatus)}</span></div>
            <div class="field"><span class="label">Estatus Documental</span><span class="value" style="color: ${docStatusColorFor(docStatus)}">${escapeHtml(docStatus)}</span></div>
          </div>

          <div class="notes">
            <h4>Bitácora de Observaciones Físicas y Documentos Faltantes:</h4>
            <p>${escapeHtml(notes)}</p>
          </div>

          <div class="signatures">
            <div class="signature">Firma del Trabajador</div>
            <div class="signature">Talento Humano</div>
          </div>

          <div class="doc-footer">Documento confidencial generado por SAD-TH para uso exclusivo del Hospital General del Sur.</div>

          <script>window.onload = function () { window.print(); window.close(); }</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const buildWorkerPdf = (worker) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;

    doc.setFillColor(13, 148, 136);
    doc.rect(0, 0, pageWidth, 25, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("SAD-TH | SISTEMA DE ARCHIVO DIGITAL", 15, 16);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text("HOSPITAL GENERAL DEL SUR - TALENTO HUMANO", pageWidth - 15, 16, { align: "right" });

    doc.setDrawColor(20, 184, 166);
    doc.setLineWidth(1.5);
    doc.line(0, 25, pageWidth, 25);

    doc.setTextColor(30, 41, 59);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("FICHA INDIVIDUAL DEL TRABAJADOR", 15, 42);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(148, 163, 184);
    doc.text(`Fecha de Emisión: ${new Date().toLocaleDateString()}`, pageWidth - 15, 42, { align: "right" });

    const drawSectionHeader = (title, y) => {
      doc.setFillColor(241, 245, 249);
      doc.rect(15, y, pageWidth - 30, 8, "F");
      doc.setTextColor(13, 148, 136);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text(title.toUpperCase(), 18, y + 6);
    };

    drawSectionHeader("1. Datos de Identidad y Registro", 52);
    doc.setFontSize(10); doc.setTextColor(71, 85, 105);

    doc.setFont("helvetica", "bold"); doc.text("Nombres del Empleado:", 20, 70);
    doc.setFont("helvetica", "normal"); doc.text(`${worker.first_name}`, 65, 70);

    doc.setFont("helvetica", "bold"); doc.text("Apellidos del Empleado:", 20, 78);
    doc.setFont("helvetica", "normal"); doc.text(`${worker.last_name}`, 65, 78);

    doc.setFont("helvetica", "bold"); doc.text("Cédula de Identidad:", 20, 86);
    doc.setFont("helvetica", "bold"); doc.setTextColor(13, 148, 136);
    doc.text(`${worker.cedula}`, 65, 86);

    doc.setFont("helvetica", "bold"); doc.setTextColor(71, 85, 105);
    doc.text("Cargo / Posición:", 20, 94);
    doc.setFont("helvetica", "normal"); doc.text(`${worker.cargo || "No especificado"}`, 65, 94);

    drawSectionHeader("2. Información de Contacto y Ubicación", 102);
    doc.setTextColor(71, 85, 105);

    doc.setFont("helvetica", "bold"); doc.text("Teléfono Celular:", 20, 120);
    doc.setFont("helvetica", "normal"); doc.text(`${worker.phone || "No registrado"}`, 65, 120);

    doc.setFont("helvetica", "bold"); doc.text("Correo Electrónico:", 20, 128);
    doc.setFont("helvetica", "normal"); doc.text(`${worker.email || "No registrado"}`, 65, 128);

    doc.setFont("helvetica", "bold"); doc.text("Dirección de Habitación:", 20, 136);
    doc.setFont("helvetica", "normal");
    const addressLines = doc.splitTextToSize(worker.address || "No registrada", 125);
    doc.text(addressLines, 65, 136);

    drawSectionHeader("3. Estatus de Expediente y Control Físico", 154);
    doc.setTextColor(71, 85, 105);

    doc.setFont("helvetica", "bold"); doc.text("Fecha de Ingreso:", 20, 172);
    doc.setFont("helvetica", "normal"); doc.text(formatDate(worker.birth_date), 65, 172);

    const { workStatus, docStatus: docStatusPdf, notes } = parseWorkerHistory(worker.medical_history);

    doc.setFont("helvetica", "bold"); doc.text("Estatus Laboral:", 20, 180);
    doc.setFont("helvetica", "normal"); doc.text(workStatus, 65, 180);

    doc.setFont("helvetica", "bold"); doc.text("Estatus Documental:", 20, 188);
    doc.setFont("helvetica", "bold");
    if (docStatusPdf === "COMPLETO") doc.setTextColor(16, 185, 129);
    else if (docStatusPdf === "CRITICO") doc.setTextColor(239, 68, 68);
    else doc.setTextColor(245, 158, 11);
    doc.text(docStatusPdf, 65, 188);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.rect(20, 198, pageWidth - 40, 42, "FD");

    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 41, 59);
    doc.text("Bitácora de Observaciones Físicas y Documentos Faltantes:", 24, 206);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    const notesLines = doc.splitTextToSize(notes, pageWidth - 48);
    doc.text(notesLines, 24, 214);

    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.4);
    doc.line(25, 256, 85, 256);
    doc.line(pageWidth - 85, 256, pageWidth - 25, 256);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text("Firma del Trabajador", 55, 262, { align: "center" });
    doc.text("Talento Humano", pageWidth - 55, 262, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text("Documento confidencial generado por SAD-TH para uso exclusivo del Hospital General del Sur.", pageWidth / 2, 280, { align: "center" });

    return doc;
  };

  const handleExportIndividualPDF = (worker) => {
    buildWorkerPdf(worker).save(`Ficha_SAD-TH_${worker.cedula}.pdf`);
  };

  const handleDownloadDossier = async (worker) => {
    if (zippingWorkerId) return;
    setZippingWorkerId(worker.id);
    const token = localStorage.getItem("token");
    try {
      const docsRes = await axios.get(`/workers/${worker.id}/documents`, { headers: { Authorization: `Bearer ${token}` } });
      const docList = Array.isArray(docsRes.data) ? docsRes.data : [];

      const folderName = `Expediente_${String(worker.cedula || worker.id).replace(/[^\p{L}\p{N}-]+/gu, "_")}`;
      const files = {};
      const usedPaths = new Set();

      files[`${folderName}/Ficha_SAD-TH_${worker.cedula}.pdf`] = new Uint8Array(buildWorkerPdf(worker).output("arraybuffer"));

      for (const doc of docList) {
        const res = await axios.get(`/documents/${doc.id}/file`, { headers: { Authorization: `Bearer ${token}` }, responseType: "arraybuffer" });
        const category = String(doc.category || "Otros").replace(/[\\/:*?"<>|]+/g, " ").trim() || "Otros";
        const rawName = String(doc.file_name || `documento_${doc.id}`).replace(/[\\/:*?"<>|]+/g, " ").trim() || `documento_${doc.id}`;
        const dotIndex = rawName.lastIndexOf(".");
        const baseName = dotIndex > 0 ? rawName.slice(0, dotIndex) : rawName;
        const extension = dotIndex > 0 ? rawName.slice(dotIndex) : "";
        let fileName = rawName;
        let copy = 2;
        while (usedPaths.has(`${category}/${fileName}`)) {
          fileName = `${baseName} (${copy})${extension}`;
          copy += 1;
        }
        usedPaths.add(`${category}/${fileName}`);
        files[`${folderName}/${category}/${fileName}`] = new Uint8Array(res.data);
      }

      const zipBlob = new Blob([zipSync(files, { level: 0, mtime: new Date() })], { type: "application/zip" });
      const url = URL.createObjectURL(zipBlob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${folderName}.zip`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);

      showToast(`Carpeta completa de ${worker.first_name} ${worker.last_name}: ${docList.length} archivo(s) digitalizado(s) + Ficha en PDF.`, "success");
    } catch (err) {
      showToast(err.response?.data?.detail || "Error al empaquetar la carpeta completa.", "error");
    } finally {
      setZippingWorkerId(null);
    }
  };

  // --- FILTROS DE EXPEDIENTES (CONSOLIDADOS) ---
  // Estatus laborales visibles según permisos granulares del usuario GUEST
  // Formato de fecha y hora institucional "DD/MM/YYYY | HH:mm"
  const formattedLoginDateTime = `${String(loginDateTime.getDate()).padStart(2, "0")}/${String(loginDateTime.getMonth() + 1).padStart(2, "0")}/${loginDateTime.getFullYear()} | ${String(loginDateTime.getHours()).padStart(2, "0")}:${String(loginDateTime.getMinutes()).padStart(2, "0")}`;

  const visibleWorkStatusOptions = (user?.role === "GUEST" && Array.isArray(user?.permissions?.allowed_work_statuses))
    ? ALL_WORK_STATUS_OPTIONS.filter(s => user?.permissions.allowed_work_statuses.includes(s))
    : ALL_WORK_STATUS_OPTIONS;

  const searchFilteredWorkers = workers.filter((w) => {
    const query = searchQuery.toLowerCase();
    return (`${w.first_name} ${w.last_name}`.toLowerCase().includes(query) || (w.cedula && w.cedula.toLowerCase().includes(query)));
  });

  const filteredWorkersList = searchFilteredWorkers;

  const VAULT_PAGE_SIZE = 10;
  const vaultTotalPages = Math.max(1, Math.ceil(filteredWorkersList.length / VAULT_PAGE_SIZE));
  const vaultPageSafe = Math.min(Math.max(vaultPage, 1), vaultTotalPages);
  const vaultPageStart = (vaultPageSafe - 1) * VAULT_PAGE_SIZE;
  const vaultPageItems = filteredWorkersList.slice(vaultPageStart, vaultPageStart + VAULT_PAGE_SIZE);

  const visorSelectedWorker = workers.find(w => w.id === visorSelectedId);

  const visorFilteredWorkers = workers.filter(w => {
    const q = visorSearch.trim().toLowerCase();
    if (!q) return true;
    return `${w.first_name} ${w.last_name}`.toLowerCase().includes(q) || (w.cedula || "").toLowerCase().includes(q);
  });

  const visorWorkStatus = (() => {
    if (!visorSelectedWorker || !visorSelectedWorker.medical_history) return "ACTIVO";
    const statusMatch = visorSelectedWorker.medical_history.match(/^\[ESTADO: (.*?)\]/);
    return statusMatch ? statusMatch[1] : "ACTIVO";
  })();

  const visorTone = getStatusTone(visorWorkStatus);

  const previewKind = previewDoc ? getPreviewKind(previewDoc) : "other";
  const previewUrl = previewDoc ? getPreviewUrl(previewDoc.file_path) : "";

  const laboralCounts = {};
  workers.forEach((w) => {
    const status = extractHistoryField(w.medical_history, "ESTADO") || "SIN ESTADO";
    laboralCounts[status] = (laboralCounts[status] || 0) + 1;
  });

  const documentalCounts = { COMPLETO: 0, PENDIENTE: 0, CRITICO: 0 };
  workers.forEach((w) => {
    documentalCounts[getDocBucket(w.medical_history)] += 1;
  });

  const statsData = { total: workers.length };

  const barLaboral = [
    ...WORK_STATUS_ORDER.map((status) => ({
      label: WORK_STATUS_LABELS[status] || status,
      value: laboralCounts[status] || 0,
    })),
    ...Object.keys(laboralCounts)
      .filter((status) => !WORK_STATUS_ORDER.includes(status))
      .sort()
      .map((status) => ({ label: WORK_STATUS_LABELS[status] || status, value: laboralCounts[status] })),
  ];

  const barDocumental = [
    { label: "Completos", value: documentalCounts.COMPLETO },
    { label: "Pendientes", value: documentalCounts.PENDIENTE },
    { label: "Críticos", value: documentalCounts.CRITICO },
  ];

  return (
    <>
      <style>{globalCss}</style>

      {/* CAPA FIJA DE FONDO (ancla la imagen a la resolución completa del viewport, evita recorte al hacer scroll) */}
      <div style={{
        position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh",
        backgroundImage: "url('/bg-medical.jpg')",
        backgroundSize: "cover", backgroundPosition: "center top", backgroundRepeat: "no-repeat",
        zIndex: -1, pointerEvents: "none"
      }} />

      <div style={styles.appContainer} className={`app-container ${theme === "light" ? "theme-light" : ""}`}>
        
        {/* === SATEFUL TOAST NOTIFICATION === */}
        {toast.isOpen && (
          <div style={{
            position: "fixed", bottom: "25px", right: "25px", backgroundColor: "var(--bg-card)",
            borderLeft: `5px solid ${toast.type === "success" ? "#10b981" : toast.type === "error" ? "#ef4444" : toast.type === "warning" ? "#f59e0b" : "#3b82f6"}`,
            padding: "15px 20px", borderRadius: "8px", boxShadow: "0 10px 25px rgba(0,0,0,0.5)", zIndex: 10010, // <-- Por encima de todos los modales (máx. 10005) para que el toast siempre se vea al frente
            display: "flex", alignItems: "center", gap: "12px", color: "var(--text-main)", minWidth: "320px", justifyContent: "space-between"
          }} className="modal-animate toast">
            <div style={{display: "flex", alignItems: "center", gap: "10px"}}>
              {toast.type === "success" && <CheckCircle size={18} color="#10b981" />}
              {toast.type === "error" && <ShieldAlert size={18} color="#ef4444" />}
              {toast.type === "warning" && <Clock size={18} color="#f59e0b" />}
              {toast.type === "info" && <File size={18} color="#3b82f6" />}
              <span style={{fontSize: "14px", fontWeight: "500"}}>{toast.message}</span>
            </div>
            <button onClick={() => setToast(prev => ({ ...prev, isOpen: false }))} style={{background: "none", border: "none", color: "var(--text-sub)", cursor: "pointer", display: "flex"}}>
              <X size={16} />
            </button>
          </div>
        )}

        {showWorkerModal && user?.role === "ADMIN" && (
          <div style={{...styles.modalOverlay, zIndex: 10004}} onClick={(e) => { if (e.target === e.currentTarget) { handleCancelEdit(); setShowWorkerModal(false); } }}>
            <div style={{...styles.modalContent, maxWidth: "620px", maxHeight: "92vh", overflowY: "auto", padding: "18px", gap: "12px"}} className="modal-animate modal-content">
              <div style={styles.modalHeader} className="modal-header">
                <div style={{display: "flex", alignItems: "center", gap: "10px"}}>
                  {editingWorkerId ? <Edit size={20} color="#38bdf8" /> : <Plus size={20} color="#38bdf8" />}
                  <h3 style={styles.modalTitle} className="modal-title">{editingWorkerId ? `Modificar Expediente: ${firstName} ${lastName}` : "Nuevo Expediente"}</h3>
                </div>
                <button type="button" onClick={() => { handleCancelEdit(); setShowWorkerModal(false); }} className="modal-close-btn btn-interactive" title="Cerrar"><X size={16} /></button>
              </div>
              <form onSubmit={handleDigitalize} onKeyDown={handleIngresoArrowNav} className="form-compact" style={{display: "flex", flexDirection: "column", gap: "9px"}}>
                <div style={styles.grid2Col} className="grid-2col">
                  <input type="text" placeholder="Nombres" value={firstName} onChange={(e) => setFirstName(sanitizeNameInput(e.target.value))} style={styles.formInput} className="input-interactive form-input" required />
                  <input type="text" placeholder="Apellidos" value={lastName} onChange={(e) => setLastName(sanitizeNameInput(e.target.value))} style={styles.formInput} className="input-interactive form-input" required />
                </div>
                <div style={styles.grid2Col} className="grid-2col">
                  <div style={{display: "flex", gap: "8px", width: "100%", minWidth: 0}} className="cedula-group">
                    <select value={cedulaPrefix} onChange={(e) => setCedulaPrefix(e.target.value)} style={{...styles.formInput, width: "74px", flexShrink: 0, padding: "12px 8px", colorScheme: "dark", cursor: "pointer"}} className="input-interactive" aria-label="Prefijo de la cédula">
                      {CEDULA_PREFIX_OPTIONS.map((prefixOption) => (
                        <option key={prefixOption} value={prefixOption}>{prefixOption}-</option>
                      ))}
                    </select>
                    <input type="text" inputMode="numeric" placeholder="Cédula (solo números)" value={cedula} onChange={(e) => setCedula(sanitizeDigitsInput(e.target.value, 10))} style={{...styles.formInput, flex: 1, minWidth: 0}} className="input-interactive" required />
                  </div>
                  <div style={styles.inputWithIcon} className="input-with-icon"><Mail size={16} style={styles.innerIcon} /><input type="email" placeholder="Correo Electrónico" value={workEmail} onChange={(e) => setWorkEmail(e.target.value)} style={{...styles.formInput, paddingLeft: "35px"}} className="input-interactive" /></div>
                </div>
                <div style={styles.grid2Col} className="grid-2col">
                  <div style={styles.inputWithIcon} className="input-with-icon"><Calendar size={16} style={styles.innerIcon} /><input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} style={{...styles.formInput, paddingLeft: "35px"}} className="input-interactive" required /></div>
                  <div style={styles.inputWithIcon} className="input-with-icon"><Phone size={16} style={styles.innerIcon} /><input type="text" inputMode="numeric" placeholder="Teléfono (solo números)" value={phone} onChange={(e) => setPhone(sanitizeDigitsInput(e.target.value, 15))} style={{...styles.formInput, paddingLeft: "35px"}} className="input-interactive" /></div>
                </div>
                <div style={styles.grid2Col} className="grid-2col">
                  <div style={styles.inputWithIcon} className="input-with-icon"><MapPin size={16} style={styles.innerIcon} /><input type="text" placeholder="Dirección Completa" value={address} onChange={(e) => setAddress(e.target.value)} style={{...styles.formInput, paddingLeft: "35px"}} className="input-interactive" /></div>
                  <div style={styles.inputWithIcon} className="input-with-icon"><Briefcase size={16} style={styles.innerIcon} /><input type="text" placeholder="Cargo / Posición Laboral" value={workCargo} onChange={(e) => setWorkCargo(e.target.value)} style={{...styles.formInput, paddingLeft: "35px"}} className="input-interactive" /></div>
                </div>
                <div style={styles.grid2Col} className="grid-2col">
                  <div style={styles.inputGroup} className="input-group">
                    <label style={{fontSize:"11px", color:"#94a3b8", marginLeft:"5px"}}>Estatus Laboral</label>
                    <GlassSelect value={workStatus} onChange={setWorkStatus} options={visibleWorkStatusOptions.map((s) => ({ value: s, label: s }))} />
                  </div>
                  <div style={styles.inputGroup} className="input-group">
                    <label style={{fontSize:"11px", color:"#94a3b8", marginLeft:"5px"}}>Estado Documental</label>
                    <GlassSelect value={docStatus} onChange={setDocStatus} options={[{ value: "COMPLETO", label: "Expediente Completo" }, { value: "PENDIENTE", label: "Faltan Documentos" }, { value: "CRITICO", label: "Faltan Docs. Críticos" }]} />
                  </div>
                </div>
                <div style={styles.inputWithIcon} className="input-with-icon">
                  <FileText size={16} style={{...styles.innerIcon, top: "14px"}} />
                  <textarea placeholder="Faltan copias de cédula..." value={archiveNotes} onChange={(e) => setArchiveNotes(e.target.value)} style={{...styles.formInput, height: "48px", paddingLeft: "35px", paddingTop: "9px", resize: "none"}} className="input-interactive form-input" required />
                </div>
                <div style={{display: "flex", gap: "10px"}}>
                  <button type="submit" style={{...styles.btnPrimary, backgroundColor: "#003d99"}} className="btn-interactive btn-deep-blue">{editingWorkerId ? "Guardar Cambios" : "Guardar Expediente"}</button>
                  <button type="button" onClick={() => { handleCancelEdit(); setShowWorkerModal(false); }} style={{...styles.btnPrimary, backgroundColor: "#334155", color: "#fff"}} className="btn-interactive">Cancelar</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* === STATEFUL CONFIRMATION MODAL === */}
        {confirm.isOpen && (
          <div style={{...styles.modalOverlay, zIndex: 10005}}>
            <div style={{...styles.modalContent, maxWidth: "420px"}} className="modal-animate modal-content">
              <div style={styles.modalHeader} className="modal-header">
                <div style={{display: "flex", alignItems: "center", gap: "10px"}}>
                  <ShieldAlert size={22} color="#f59e0b" />
                  <h3 style={styles.modalTitle} className="modal-title">{confirm.title}</h3>
                </div>
                <button onClick={handleCloseConfirm} className="modal-close-btn btn-interactive" title="Cerrar"><X size={16} /></button>
              </div>
              <p style={{color: "var(--text-sub)", fontSize: "14px", margin: "10px 0", lineHeight: "1.5"}}>{confirm.message}</p>
              <div style={{display: "flex", gap: "10px", marginTop: "10px"}}>
                <button onClick={handleCloseConfirm} style={{...styles.btnPrimary, backgroundColor: "#334155", color: "#fff"}} className="btn-interactive">Cancelar</button>
                <button onClick={confirm.onConfirm} style={{...styles.btnPrimary, backgroundColor: "#ef4444"}} className="btn-interactive">Confirmar</button>
              </div>
            </div>
          </div>
        )}

               {showEditDocModal && editingDoc && (
          <div style={styles.modalOverlay} className="modal-overlay">
            <div style={{...styles.modalContent, maxWidth: "420px"}} className="modal-animate modal-content">
              <div style={styles.modalHeader} className="modal-header">
                <div style={{display: "flex", alignItems: "center", gap: "10px"}}>
                  <Edit size={20} color="#3b82f6" />
                  <h3 style={styles.modalTitle} className="modal-title">Modificar Documento</h3>
                </div>
                <button onClick={handleCloseEditDoc} className="modal-close-btn btn-interactive" title="Cerrar"><X size={16} /></button>
              </div>
              <form onSubmit={handleUpdateDocument} style={{display: "flex", flexDirection: "column", gap: "12px", marginTop: "10px"}}>
                <div style={styles.inputGroup} className="input-group">
                  <label style={{fontSize: "11px", color: "var(--text-sub)", marginLeft: "5px"}}>Nombre del Archivo</label>
                  <input type="text" value={editDocFileName} onChange={(e) => setEditDocFileName(e.target.value)} style={styles.formInput} className="input-interactive form-input" required />
                </div>
                <div style={styles.inputGroup} className="input-group">
                  <label style={{fontSize: "11px", color: "var(--text-sub)", marginLeft: "5px"}}>Categoría</label>
                  <GlassSelect value={editDocCategory} onChange={setEditDocCategory} options={[{ value: "Cédula", label: "Cédula" }, { value: "Título", label: "Título" }, { value: "Contrato", label: "Contrato" }, { value: "Certificado Médico", label: "Certificado Médico" }, { value: "Otros", label: "Otros" }]} />
                </div>
                <div style={styles.inputGroup} className="input-group">
                  <label style={{fontSize: "11px", color: "var(--text-sub)", marginLeft: "5px"}}>Estado Documental</label>
                  <GlassSelect value={editDocStatus} onChange={setEditDocStatus} options={[{ value: "digitalizado", label: "Digitalizado" }, { value: "COMPLETO", label: "Completo" }, { value: "PENDIENTE", label: "Pendiente" }]} />
                </div>
                <div style={{display: "flex", gap: "10px", marginTop: "5px"}}>
                  <button type="button" onClick={handleCloseEditDoc} style={{...styles.btnPrimary, backgroundColor: "#334155", color: "#fff"}} className="btn-interactive">Cancelar</button>
                  <button type="submit" style={{...styles.btnPrimary, backgroundColor: "#003d99"}} className="btn-interactive btn-deep-blue">Guardar Cambios</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {showDocModal && selectedWorker && (
          <div style={styles.modalOverlay} className="modal-overlay">
            <div style={{...styles.modalContent, maxWidth: "880px"}} className="modal-animate modal-content docs-modal">
              <div style={styles.modalHeader} className="modal-header">
                <div style={{display: "flex", alignItems: "center", gap: "12px", minWidth: 0}}>
                  <FolderArchive size={26} color="#38bdf8" style={{flexShrink: 0}} />
                  <div style={{minWidth: 0}}>
                    <h3 style={{margin: 0, color: "#ffffff", fontSize: "18px", fontWeight: "bold"}}>Expediente Laboral</h3>
                    <p style={{margin: "4px 0 0 0", color: "#38bdf8", fontSize: "13px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"}}>{selectedWorker.first_name} {selectedWorker.last_name} · C.I. {selectedWorker.cedula}</p>
                  </div>
                </div>
                <button type="button" onClick={handleCloseDocs} className="modal-close-btn btn-interactive" title="Cerrar"><X size={16} /></button>
              </div>
              <div className="docs-modal-grid">
                <div className="docs-modal-left">
                  {user?.role === "ADMIN" ? (
                    <form onSubmit={handleUploadDoc} className="upload-panel">
                      <div style={{display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap"}}>
                        <input type="file" ref={docFileInputRef} onChange={(e) => setFileUpload(e.target.files[0] || null)} style={{display: "none"}} />
                        <button type="button" onClick={() => docFileInputRef.current && docFileInputRef.current.click()} className="file-pick-btn btn-interactive">📎 Seleccionar Archivo (PDF, JPG, PNG)</button>
                        {fileUpload && (
                          <span className="file-name-pill">
                            <span style={{minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "230px"}}>{fileUpload.name}</span>
                            <button type="button" onClick={() => { setFileUpload(null); if (docFileInputRef.current) docFileInputRef.current.value = ""; }} className="file-drop-x" title="Quitar archivo seleccionado"><X size={11} /></button>
                          </span>
                        )}
                      </div>
                      <input type="text" placeholder="Descripción o título del documento (Opcional)" value={fileDesc} onChange={(e) => setFileDesc(e.target.value)} style={styles.formInput} className="input-interactive form-input" />
                      <div style={{display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "var(--text-sub)", flexWrap: "wrap"}}>
                        <Bot size={14} color="#0d9488" /> <span>Modo de Análisis:</span>
                        <button type="button" onClick={() => setScanAnalysisMode("fast")} className="mode-pill" data-active={scanAnalysisMode === "fast"}>Rápido</button>
                        <button type="button" onClick={() => setScanAnalysisMode("full")} className="mode-pill" data-active={scanAnalysisMode === "full"}>Completo</button>
                      </div>
                      <button type="submit" className="upload-submit" disabled={isUploading}>{isUploading ? "Analizando..." : "Subir"}</button>
                    </form>
                  ) : (
                    <div className="docs-guest-note">
                      <ShieldAlert size={20} color="#38bdf8" />
                      <span>Solo los administradores pueden digitalizar documentos en la bóveda del expediente.</span>
                    </div>
                  )}
                </div>
                <div className="docs-modal-right">
              
              <div>
                <div className="docs-side-head">
                  <FolderArchive size={15} color="#38bdf8" />
                  <span style={{fontSize: "13px", fontWeight: "bold", color: "var(--text-main)", textTransform: "uppercase", letterSpacing: "0.5px"}}>Documentos en Bóveda</span>
                  <span style={{...styles.recordBadge, backgroundColor: "#0052cc"}} className="record-badge">{workerDocs.length}</span>
                </div>
                {workerDocs.length === 0 ? (
                  <p style={{color: "#64748b", textAlign: "center", fontStyle: "italic", fontSize: "13px", margin: "8px 0"}}>Sin archivos.</p>
                ) : (
                  <div className="doc-scroll">
                    {workerDocs.map(doc => {
                      const uploader = systemUsers.find(u => u.id === doc.uploaded_by);
                      const uploaderName = uploader ? uploader.username : `ID: ${doc.uploaded_by}`;
                      const isPdf = /\.pdf$/i.test(String(doc.file_name || ""));
                      const isApproved = doc.document_status === "validado" || doc.document_status === "COMPLETO";
                      const statusLabel = isApproved ? "validado" : "digitalizado";
                      const statusColor = isApproved ? "#10b981" : "#38bdf8";
                      return (
                        <div key={doc.id} className="doc-row">
                          <div style={{display: "flex", alignItems: "center", gap: "10px", minWidth: 0, flex: 1}}>
                            <FileText size={16} color={isPdf ? "#f87171" : "#38bdf8"} style={{flexShrink: 0}} />
                            <div style={{minWidth: 0}}>
                              <div className="doc-row-name" style={{fontSize: "13px", color: "#ffffff", fontWeight: "bold", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"}}>{doc.file_name}</div>
                              <div style={{display: "flex", alignItems: "center", flexWrap: "wrap", gap: "8px", marginTop: "4px", fontSize: "11px", color: "var(--text-sub)"}}>
                                <span className="doc-meta-badge" style={{backgroundColor: "rgba(0, 82, 204, 0.22)", border: "1px solid rgba(0, 82, 204, 0.5)", color: "#93c5fd"}}>{doc.category}</span>
                                <span className="doc-meta-badge" title={`Estado documental: ${doc.document_status}`} style={{backgroundColor: `${statusColor}1a`, border: `1px solid ${statusColor}59`, color: statusColor}}>• {statusLabel}</span>
                                <span>📁 Carpeta {doc.folder_number || "S/N"}</span>
                                <span className="doc-row-trans" style={{overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>Transcriptor: {uploaderName}</span>
                              </div>
                            </div>
                          </div>
                          <div style={{display: "flex", gap: "6px", alignItems: "center", flexShrink: 0}}>
                            <button type="button" onClick={() => handleOpenPreview(doc)} className="doc-view-btn btn-interactive" title="Ver documento"><ExternalLink size={13} /> Ver</button>
                            {user?.role === "ADMIN" && (
                              <button type="button" onClick={() => handleDeleteDocument(doc.id)} className="doc-del-btn btn-interactive" title="Eliminar Documento"><Trash2 size={14} /></button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {previewDoc && (
          <div style={styles.modalOverlay} onClick={handleClosePreview}>
            <div ref={previewPanelRef} tabIndex={-1} onKeyDown={handlePreviewKeyDown} onClick={(e) => e.stopPropagation()} className="modal-animate modal-content preview-panel" style={{...styles.modalContent, width: "94vw", maxWidth: "1180px", height: "90vh", padding: 0, gap: 0, overflow: "hidden"}}>
              <div style={{...styles.modalHeader, padding: "14px 20px"}} className="modal-header">
                <div style={{display: "flex", alignItems: "center", gap: "12px", minWidth: 0}}>
                  <FileText size={22} color="#38bdf8" />
                  <div style={{minWidth: 0}}>
                    <h3 style={{...styles.modalTitle, fontSize: "16px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"}} className="modal-title">{previewDoc.file_name}</h3>
                    <p style={{margin: "3px 0 0 0", color: "var(--text-sub)", fontSize: "12px"}}>{previewDoc.category} · Carpeta {previewDoc.folder_number || "S/N"}</p>
                  </div>
                </div>
                <div className="preview-toolbar" style={{display: "flex", alignItems: "center", gap: "8px"}}>
                  <div style={{display: "flex", alignItems: "center", gap: "4px", backgroundColor: "rgba(2, 6, 23, 0.75)", border: "1px solid var(--border-color)", borderRadius: "8px", padding: "4px 6px"}}>
                    <button type="button" onClick={() => handlePreviewZoom(-0.25)} style={styles.previewZoomBtn} className="btn-interactive preview-zoom-btn" title="Alejar (-)"><ZoomOut size={16} /></button>
                    <span style={{minWidth: "46px", textAlign: "center", fontSize: "12px", fontWeight: "bold", color: "var(--text-main)"}}>{Math.round(previewZoom * 100)}%</span>
                    <button type="button" onClick={() => handlePreviewZoom(0.25)} style={styles.previewZoomBtn} className="btn-interactive preview-zoom-btn" title="Acercar (+)"><ZoomIn size={16} /></button>
                    <button type="button" onClick={() => setPreviewZoom(1)} style={styles.previewZoomBtn} className="btn-interactive preview-zoom-btn" title="Restablecer al 100% (0)"><Scan size={15} /></button>
                  </div>
                  <button type="button" onClick={handleToggleFullscreen} style={{...styles.previewZoomBtn, padding: "5px 8px"}} className="btn-interactive preview-zoom-btn" title={isPreviewFullscreen ? "Salir de pantalla completa (F)" : "Pantalla completa (F)"}>{isPreviewFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}</button>
                  <button type="button" onClick={handleClosePreview} className="modal-close-btn btn-interactive" title="Cerrar (Esc)"><X size={16} /></button>
                </div>
              </div>

              <div ref={previewStageRef} className={`preview-stage${previewKind === "image" ? " preview-stage--image" : ""}`} onPointerDown={handleStagePointerDown} onPointerMove={handleStagePointerMove} onPointerUp={handleStagePointerUp} onPointerCancel={handleStagePointerUp} style={{position: "relative", flex: 1, minHeight: 0, overflow: "auto", backgroundColor: "#020617", padding: "14px", boxSizing: "border-box"}}>
                <div style={{width: `${previewZoom * 100}%`, height: `${previewZoom * 100}%`, transition: "width 0.18s ease, height 0.18s ease", borderRadius: "6px", overflow: "hidden"}}>
                  {previewKind === "image" && (
                    <img src={previewUrl} alt={previewDoc.file_name} draggable={false} style={{width: "100%", height: "100%", objectFit: "contain", display: "block", backgroundColor: "#fff"}} />
                  )}
                  {previewKind === "pdf" && (
                    <iframe src={previewUrl} title={previewDoc.file_name} style={{width: "100%", height: "100%", border: 0, display: "block", backgroundColor: "#fff"}} />
                  )}
                  {previewKind === "other" && (
                    <div style={{width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "14px", backgroundColor: "#0f172a", borderRadius: "6px", padding: "20px", textAlign: "center"}}>
                      <FileText size={46} color="#475569" />
                      <p style={{margin: 0, color: "var(--text-sub)", fontSize: "14px"}}>No hay vista previa integrada para este tipo de archivo.</p>
                      <a href={previewUrl} target="_blank" rel="noreferrer" style={styles.btnDocLink} className="btn-interactive btn-doc-link"><ExternalLink size={14} /> Abrir archivo</a>
                    </div>
                  )}
                </div>
              </div>

              <div className="preview-footer" style={{display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", padding: "10px 20px", borderTop: "1px solid var(--border-color)", flexShrink: 0, fontSize: "11px", color: "var(--text-sub)"}}>
                <div className="preview-hints" style={{display: "flex", flexDirection: "column", gap: "3px"}}>
                  <span>{previewKind === "image" ? "Ratón: arrastra el documento para desplazar · " : ""}Ctrl + rueda para acercar/alejar</span>
                  <span>Teclado: <strong style={{color: "var(--text-main)"}}>↑ ↓ ← →</strong> desplazan · <strong style={{color: "var(--text-main)"}}>+ − 0</strong> zoom · <strong style={{color: "var(--text-main)"}}>F</strong> pantalla completa · <strong style={{color: "var(--text-main)"}}>Esc</strong> cerrar</span>
                </div>
                <a href={previewUrl} target="_blank" rel="noreferrer" style={{display: "flex", alignItems: "center", gap: "5px", color: "#38bdf8", textDecoration: "none", fontWeight: "bold"}} className="btn-interactive"><ExternalLink size={12} /> Pestaña nueva</a>
              </div>
            </div>
          </div>
        )}

        {user && (
          <>
            <div className={`sidebar-overlay ${sidebarMobileOpen ? "is-visible" : ""}`} onClick={() => setSidebarMobileOpen(false)} />
            <aside className={`app-sidebar ${sidebarExpanded ? "is-expanded" : "is-collapsed"} ${sidebarMobileOpen ? "is-open" : ""}`}>
              <div className="sidebar-brand">
                <FolderArchive size={26} color="#0d9488" />
                <span className="sidebar-brand-text">Archivo Digital</span>
              </div>
              <nav className="sidebar-nav">
                {getVisibleSections(user).map((tab) => (
                  <button key={tab.id} type="button" onClick={() => { setActiveTab(tab.id); setSidebarMobileOpen(false); }}
                    className={`sidebar-item ${activeTab === tab.id ? "active" : ""}`} title={tab.label}>
                    <span className="sidebar-item-icon">{tab.icon}</span>
                    <span className="sidebar-item-label">{tab.label}</span>
                  </button>
                ))}
              </nav>
              <div className="sidebar-foot">
                <button type="button" ref={userMenuTriggerRef}
                  onClick={() => { if (userMenuOpen) { closeUserMenu(); } else { openUserMenu(); } }}
                  className={`sidebar-user ${userMenuOpen ? "is-open" : ""}`}
                  title={`${user.username} — menú de usuario`} aria-haspopup="menu" aria-expanded={userMenuOpen}>
                  <span className="sidebar-avatar">{(user.username || "?").charAt(0).toUpperCase()}</span>
                  <span className="sidebar-user-meta">
                    <span className="sidebar-user-name">{user.username}</span>
                    <span className="sidebar-user-role">{user?.role}</span>
                  </span>
                  <span className="sidebar-user-menu-icon"><MoreHorizontal size={16} /></span>
                </button>
                <button type="button" onClick={() => setSidebarExpanded(prev => !prev)} className="sidebar-toggle"
                  title={sidebarExpanded ? "Contraer menú" : "Expandir menú"}>
                  {sidebarExpanded ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
                  <span className="sidebar-toggle-text">{sidebarExpanded ? "Contraer menú" : "Expandir menú"}</span>
                </button>
              </div>
            </aside>

            {userMenuOpen && (
              <div className="user-menu-popover" role="menu" style={{ position: "fixed", left: userMenuPos.left, bottom: userMenuPos.bottom, zIndex: 9600 }}>
                <div className="user-menu-head">
                  <span className="user-menu-name">{user.username}</span>
                  <span className="user-menu-role">{user?.role === "ADMIN" ? "Administrador" : user?.role === "GUEST" ? "Guest" : user?.role}</span>
                </div>
                <div className="user-menu-sep" />
                {(user?.role === "ADMIN" && pendingResetRequests.length > 0) && (
                  <button type="button" role="menuitem" className="user-menu-item" onClick={() => { positionUserMenu(); closeUserMenu(); setShowNotificationPopup(true); }}>
                    <Bell size={14} />
                    <span>Notificaciones</span>
                    <span className="user-menu-badge">{pendingResetRequests.length}</span>
                  </button>
                )}
                <button type="button" role="menuitem" className="user-menu-item user-menu-item-logout" onClick={() => { closeUserMenu(); handleLogoutRequest(); }}>
                  <LogOut size={14} />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            )}

            {showNotificationPopup && user?.role === "ADMIN" && pendingResetRequests.length > 0 && (
              <>
                <div onClick={() => setShowNotificationPopup(false)} style={{position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: 9590}} />
                <div className="notification-popup" style={{
                  position: "fixed", left: userMenuPos.left, bottom: userMenuPos.bottom, zIndex: 9600,
                  backgroundColor: "rgba(15,23,42,0.95)",
                  border: "1px solid rgba(255,255,255,0.12)", borderRadius: "8px", padding: "12px 16px",
                  width: "260px", boxShadow: "0 8px 24px rgba(0,0,0,0.5)", color: "#e2e8f0"
                }}>
                  <div style={{fontSize: "11px", fontWeight: "700", color: "#f87171", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "8px"}}>Notificación</div>
                  {pendingResetRequests.map((req, idx) => (
                    <div key={idx} style={{fontSize: "13px", color: "#cbd5e1", lineHeight: "1.4", padding: "4px 0", borderBottom: "1px solid rgba(255,255,255,0.06)"}}>
                      El usuario <strong style={{color: "#38bdf8"}}>{req.username}</strong> solicitó restablecer su contraseña.
                    </div>
                  ))}
                  <button onClick={() => { setPendingResetRequests([]); setShowNotificationPopup(false); }} style={{
                    marginTop: "2px", marginBottom: "6px", width: "100%", backgroundColor: "#10b981", color: "#fff",
                    border: "none", borderRadius: "6px", padding: "6px", fontSize: "12px", fontWeight: "600", cursor: "pointer"
                  }}>Marcar como leído</button>
                  <button onClick={() => setShowNotificationPopup(false)} style={{
                    marginTop: "6px", width: "100%", backgroundColor: "transparent", border: "1px solid rgba(255,255,255,0.15)", color: "#94a3b8",
                    borderRadius: "6px", padding: "6px", fontSize: "12px", fontWeight: "600", cursor: "pointer"
                  }}>Cerrar</button>
                </div>
              </>
            )}
          </>
        )}

        {!user ? (
          // === LOGIN ===
          <div className="login-wrapper" style={{
            position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh",
            backgroundColor: "#0f172a",
            display: "flex", flexDirection: "row", alignItems: "stretch", justifyContent: "flex-start",
            zIndex: 5000, overflow: "hidden"
          }}>
            <span style={{position: "absolute", top: "20px", right: "25px", color: "#94a3b8", fontSize: "13px", zIndex: 20}}>{formattedLoginDateTime}</span>

            <div className="login-split-left">
            <form onSubmit={handleLogin} style={{
              width: "100%", maxWidth: "28rem", margin: "0 auto",
              display: "flex", flexDirection: "column", gap: "20px"
            }}>
              <div>
                <p className="login-title" style={{margin: 0, color: "#e2e8f0", fontSize: "14px", fontWeight: "500", textAlign: "center", paddingBottom: "15px", borderBottom: "1px solid rgba(255, 255, 255, 0.1)"}}>Acceso Personal | Hospital General del Sur</p>
              </div>

              {error && <div style={styles.alertError} className="alert-error">{error}</div>}

              <div style={styles.inputGroup} className="input-group">
                <label style={{color: "#cbd5e1", fontSize: "13px", fontWeight: "500"}}>Nombre de Usuario</label>
                <div style={{position: "relative"}} className="input-with-icon">
                  <User size={16} color="#94a3b8" style={{position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none"}} />
                  <input
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={{width: "100%", padding: "12px", paddingLeft: "40px", borderRadius: "8px", border: "1px solid rgba(255, 255, 255, 0.15)", backgroundColor: "rgba(30, 41, 59, 0.6)", color: "#fff", boxSizing: "border-box", fontSize: "14px"}}
                    className="input-interactive"
                    placeholder="Ej. Jose"
                    required
                  />
                </div>
              </div>

              <div style={styles.inputGroup} className="input-group">
                <label style={{color: "#cbd5e1", fontSize: "13px", fontWeight: "500"}}>Clave de Acceso</label>
                <div style={{position: "relative"}} className="input-with-icon">
                  <Lock size={16} color="#94a3b8" style={{position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none"}} />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{width: "100%", padding: "12px", paddingLeft: "40px", paddingRight: "40px", borderRadius: "8px", border: "1px solid rgba(255, 255, 255, 0.15)", backgroundColor: "rgba(30, 41, 59, 0.6)", color: "#fff", boxSizing: "border-box", fontSize: "14px"}}
                    className="input-interactive login-pass"
                    placeholder="••••••••"
                    required
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} style={{position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", display: "flex", padding: 0}} title={showPassword ? "Ocultar clave" : "Mostrar clave"}>
                    {showPassword ? <EyeOff size={16} color="#94a3b8" /> : <Eye size={16} color="#94a3b8" />}
                  </button>
                </div>
              </div>

              <button type="submit" style={{
                backgroundColor: "#0052cc", color: "#ffffff", fontWeight: "700", fontSize: "14px",
                letterSpacing: "0.5px", padding: "13px", borderRadius: "8px", border: "none",
                textTransform: "uppercase", cursor: "pointer"
              }} className="btn-interactive btn-electric-blue" disabled={loading}>{loading ? "Autenticando..." : "Ingresar"}</button>

              <div style={{display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "4px", fontSize: "12px", textAlign: "center", marginTop: "16px"}}>
                <span style={{color: "#94a3b8"}}>¿Olvido su contraseña?</span>
                <button type="button" onClick={() => { setResetUsername(""); setShowResetPasswordModal(true); }} className="btn-interactive" style={{
                  backgroundColor: "transparent", border: "none", color: "#0d9488", cursor: "pointer", fontSize: "12px", fontWeight: "600", padding: "0", textDecoration: "underline"
                }}>Solicitar acceso</button>
              </div>
              <span className="login-copyright" style={{width: "100%", marginTop: "auto", paddingTop: "24px", textAlign: "center", color: "#64748b", fontSize: "12px"}}>@ 2026 Desarrollado por José Ochoa | All Rights Reserved</span>
            </form>
            </div>

            <div className="login-split-right" style={{
              backgroundImage: "url('/bg-medical.jpg')",
              backgroundSize: "cover", backgroundPosition: "center", backgroundRepeat: "no-repeat"
            }}>
              <div className="login-hero">
                <img src="/Logo.png" alt="Hospital General del Sur" className="login-hero-logo" />
                <h1 className="login-hero-title">SAD-TH</h1>
                <p className="login-hero-subtitle">Sistema de Gestión Documental</p>
                <p className="login-hero-desc">Sistema centralizado de expedientes laborales con auditoría automatizada y preservación de archivos fisicos.</p>
              </div>
            </div>

            {showResetPasswordModal && (
              <div style={{
                position: "absolute",
                top: 0, left: 0, right: 0, bottom: 0,
                backgroundColor: "rgba(0,0,0,0.7)",
                backdropFilter: "blur(4px)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 100
              }}>
                <div style={{
                  backgroundColor: "rgba(15,23,42,0.9)",
                  backdropFilter: "blur(12px)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "12px",
                  padding: "24px 32px",
                  textAlign: "center",
                  width: "340px",
                  maxWidth: "90vw",
                  color: "#e2e8f0"
                }}>
                  <h3 style={{margin: "0 0 16px", fontSize: "20px", fontWeight: "700", color: "#ffffff", display: "flex", alignItems: "center", justifyContent: "space-between"}}>
                    <span>Restablecer Contraseña</span>
                    <button onClick={() => setShowResetPasswordModal(false)} style={{background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "50%", width: "28px", height: "28px", color: "#94a3b8", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s ease"}} className="btn-interactive" title="Cerrar"><X size={14} /></button>
                  </h3>
                  <p style={{margin: "0 0 20px", fontSize: "14px", color: "#94a3b8"}}>Ingrese el nombre de usuario para solicitar un restablecimiento de contraseña. El administrador recibirá la petición y le enviará un nuevo acceso.</p>
                  <div style={{margin: "0 0 16px", display: "flex", gap: "8px"}}>
                    <input
                      type="text"
                      value={resetUsername}
                      onChange={(e) => setResetUsername(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && resetUsername) {
                          const resetRequest = {
                            username: resetUsername,
                            type: "password_reset",
                            timestamp: new Date().toISOString()
                          };
                          setPendingResetRequests(prev => [...prev, resetRequest]);
                          setResetUsername("");
                          setShowResetPasswordModal(false);
                          showToast("Petición de restablecimiento enviada al administrador.", "success")
                        }
                      }}
                      style={{flex: 1, padding: "8px", borderRadius: "6px", border: "1px solid rgba(255,255,255,0.2)", backgroundColor: "rgba(30,41,59,0.6)", color: "#fff", fontSize: "13px"}}
                      required
                    />
                    <button type="button" onClick={() => {
                      if (!resetUsername) return;
                      // Send password reset request to admin
                      const resetRequest = {
                        username: resetUsername,
                        type: "password_reset",
                        timestamp: new Date().toISOString()
                      };
                      setPendingResetRequests(prev => [...prev, resetRequest]);
                      setResetUsername("");
                      setShowResetPasswordModal(false);
                      showToast("Petición de restablecimiento enviada al administrador.", "success");
                    }} style={{
                      backgroundColor: "#0d9488", color: "#fff", padding: "8px 16px",
                      border: "none", borderRadius: "6px", fontSize: "13px", fontWeight: "600", cursor: "pointer"
                    }}>Enviar Petición</button>
                  </div>
                  <p style={{margin: "16px 0 0", fontSize: "12px", color: "#64748b"}}>
                    El admin le responderá en breve con sus nuevas credenciales.
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          // === DASHBOARD ===
          <div style={styles.dashboardContainer} className="dashboard-container">
            {showGuestModeModal && (
              <div style={{
                position: "fixed",
                top: 0, left: 0, right: 0, bottom: 0,
                backgroundColor: "rgba(0,0,0,0.7)",
                backdropFilter: "blur(4px)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 9500
              }}>
                <div style={{
                  backgroundColor: "rgba(15,23,42,0.9)",
                  backdropFilter: "blur(12px)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "12px",
                  padding: "32px 48px",
                  textAlign: "center",
                  width: "360px",
                  maxWidth: "90vw",
                  color: "#e2e8f0"
                }}>
                  <h3 style={{margin: "0 0 16px", fontSize: "20px", fontWeight: "700", color: "#ffffff"}}>Modo invitado</h3>
                  <p style={{margin: "0 0 24px", fontSize: "14px", color: "#94a3b8"}}>Usted tiene acceso restringido. Solo podrá ver las pestañas autorizadas.</p>
                  <button onClick={() => setShowGuestModeModal(false)} style={{
                    backgroundColor: "#0d9488",
                    color: "#fff",
                    padding: "10px 24px",
                    border: "none",
                    borderRadius: "8px",
                    fontSize: "14px",
                    fontWeight: "600",
                    cursor: "pointer",
                    transition: "background-color 0.2s"
                  }} className="btn-interactive btn-primary">
                    Continuar
                  </button>
                </div>
              </div>
            )}
            <header style={styles.header} className="header">
              <button type="button" onClick={() => setSidebarMobileOpen(prev => !prev)} className="sidebar-burger" title="Abrir menú"><Menu size={20} /></button>
            </header>

            {activeTab === "archive" && (
              <div style={{display: "flex", flexDirection: "column", gap: "14px", width: "100%"}}>
                <div className="tab-enter vault-toolbar" style={styles.vaultToolbar}>
                  <div style={{display: "flex", alignItems: "center", flexShrink: 0}}>
                    <h3 style={{margin: 0, fontSize: "18px", fontWeight: 700, color: "#ffffff", whiteSpace: "nowrap"}}>Bóveda Digital</h3>
                  </div>
                  {recordsLoaded && (
                    <div style={{flex: 1, display: "flex", justifyContent: "center", minWidth: "220px"}}>
                      <div className="searchBarWrapper" style={{...styles.searchBarWrapper, maxWidth: "440px", width: "100%"}}><Search size={16} className="searchIcon" style={styles.searchIcon} /><input type="text" placeholder="Buscar por Cédula o Nombre..." value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setVaultPage(1); }} style={styles.searchInputField} className="input-interactive search-input" /></div>
                    </div>
                  )}
                  {user?.role === "ADMIN" && (
                    <div className="vault-actions" style={{display: "flex", gap: "8px", flexShrink: 0}}>
                      <button type="button" onClick={handleOpenNewWorker} style={{...styles.btnPrimary, width: "auto", backgroundColor: "#003d99", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px"}} className="btn-interactive btn-deep-blue"><Plus size={16} /> Nuevo Expediente</button>
                      <button type="button" onClick={() => autoRegisterInputRef.current && autoRegisterInputRef.current.click()} style={{...styles.btnPrimary, width: "auto", backgroundColor: "rgba(0, 61, 153, 0.35)", display: "flex", alignItems: "center", justifyContent: "center"}} className="btn-interactive btn-attach" disabled={isAutoRegistering} title="Crea el expediente automáticamente a partir de un PDF/Imagen escaneado">{isAutoRegistering ? <Loader2 size={17} style={{animation: "spin 1s linear infinite"}} /> : <Paperclip size={17} />}</button>
                      {isAutoRegistering && (
                        <span style={{display: "inline-flex", alignItems: "center", fontSize: "13px", fontWeight: "600", color: "#38bdf8", whiteSpace: "nowrap"}}>Analizando...</span>
                      )}
                      <input type="file" ref={autoRegisterInputRef} onChange={handleAutoRegisterWorker} accept=".pdf,image/*" style={{display: "none"}} />
                    </div>
                  )}
                </div>
                <div data-vault-root className="tab-enter" style={{position: "relative", display: "flex", flexDirection: "column", width: "100%", animationDelay: "90ms"}}>
                  <div style={styles.vaultCard} className="vault-card">
                    {!recordsLoaded ? (
                      <div style={styles.placeholderBox} className="placeholder-box"><FolderArchive size={40} color="#334155" style={{marginBottom: "10px"}} /><p style={{margin: 0, color: "var(--text-sub)", fontWeight: "bold"}}>Bóveda Cerrada</p></div>
                    ) : (
                      <div style={styles.vaultScroll} className="vault-scroll">
                        <div style={styles.vaultTable} className="vault-table">
                          <div style={styles.vaultHead} className="vault-head">
                            <span>Trabajador</span>
                            <span>Cargo &amp; Contacto</span>
                            <span>Estatus Laboral</span>
                            <span>Auditoría</span>
                            <span style={{textAlign: "center"}}>Acciones</span>
                          </div>
                          {filteredWorkersList.length === 0 ? (
                            <div style={{padding: "40px 16px", textAlign: "center", color: "var(--text-sub)", fontSize: "13px", fontStyle: "italic"}}>Sin expedientes en la bóveda</div>
                          ) : vaultPageItems.map((w) => {
                            const fullMatch = w.medical_history ? w.medical_history.match(/^\[ESTADO: (.*?)\] \[DOCS: (.*?)\] - (.*)$/) : null;
                            const partialMatch = w.medical_history ? w.medical_history.match(/^\[ESTADO: (.*?)\] - (.*)$/) : null;

                            let status = "N/A", docSt = "PENDIENTE", notes = w.medical_history;
                            if (fullMatch) { status = fullMatch[1]; docSt = fullMatch[2]; notes = fullMatch[3]; }
                            else if (partialMatch) { status = partialMatch[1]; docSt = "PENDIENTE"; notes = partialMatch[2]; }

                            const badge = getDocBadge(docSt);
                            const statusTone = getStatusTone(status);

                            return (
                              <div key={w.id} className="vault-row" style={styles.vaultRow}>
                                <div style={{minWidth: 0}}>
                                  <div style={{fontSize: "14px", fontWeight: "700", color: "#ffffff", lineHeight: "1.35"}}>{w.first_name} {w.last_name}</div>
                                  <div style={{fontSize: "12px", color: "#38bdf8"}}>C.I. {w.cedula}</div>
                                </div>
                                <div style={{minWidth: 0}}>
                                  <div style={{fontSize: "13px", color: "#cbd5e1"}}>{w.cargo || "No especificado"}</div>
                                  <div style={{fontSize: "12px", color: "#94a3b8"}}>{w.email || "Sin correo registrado"}</div>
                                </div>
                                <div style={{minWidth: 0}}>
                                  <span title={`Estatus: ${status}`} style={{display: "inline-flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box", height: "22px", minWidth: "130px", lineHeight: "1", fontSize: "11px", fontWeight: "bold", padding: "0 10px", borderRadius: "999px", color: statusTone.color, backgroundColor: statusTone.bg, border: `1px solid ${statusTone.border}`, maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>• {status}</span>
                                </div>
                                <div style={{minWidth: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", flexWrap: "wrap"}}>
                                  {auditingWorkerId === w.id ? (
                                    <span style={{display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px", boxSizing: "border-box", height: "22px", minWidth: "104px", lineHeight: "1", fontSize: "11px", fontWeight: "bold", padding: "0 10px", borderRadius: "999px", color: "#38bdf8", backgroundColor: "rgba(13, 148, 136, 0.16)", border: "1px solid rgba(13, 148, 136, 0.5)"}}>
                                      <Loader2 size={12} color="#38bdf8" style={{animation: "spin 1s linear infinite"}} /> Analizando...
                                    </span>
                                  ) : (
                                    <>
                                      <span title={`Auditoría: ${badge.label}`} style={{display: "inline-flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box", height: "22px", minWidth: "104px", lineHeight: "1", fontSize: "11px", fontWeight: "bold", padding: "0 10px", borderRadius: "999px", color: badge.color, backgroundColor: badge.bg, border: `1px solid ${badge.border}`}}>{badge.mark} {badge.label}</span>
                                      <button type="button" className="vault-note" title="Ver nota del expediente" onMouseEnter={(e) => openNoteTip(w, notes, e)} onMouseLeave={scheduleNoteClose} style={{display: "inline-flex", alignItems: "center", boxSizing: "border-box", height: "22px", gap: "5px", padding: "0 9px", lineHeight: "1", fontSize: "11px", fontWeight: "600", color: "#94a3b8", backgroundColor: "rgba(255, 255, 255, 0.05)", border: "1px solid rgba(255, 255, 255, 0.12)", borderRadius: "999px", cursor: "pointer"}}>
                                        <FileText size={11} color="#64748b" /> Nota
                                      </button>
                                    </>
                                  )}
                                </div>
                                <div style={{display: "flex", gap: "6px", alignItems: "center", justifyContent: "center"}}>
                                  {zippingWorkerId === w.id ? (
                                    <span className="btn-glass" title="Empaquetando carpeta completa..." style={{padding: "6px", cursor: "progress"}}>
                                      <Loader2 size={14} color="#2dd4bf" style={{animation: "spin 1s linear infinite"}} />
                                    </span>
                                  ) : (
                                    <button type="button" data-download-menu onClick={(e) => toggleDownloadMenu(w, e)} className="btn-interactive btn-glass btn-glass-icon" title="Acciones del expediente" aria-haspopup="menu" aria-expanded={Boolean(downloadMenu && downloadMenu.id === w.id)}>
                                      <MoreVertical size={14} color="#94a3b8" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        <div className="vault-cards">
                          {filteredWorkersList.length === 0 ? (
                            <div style={{padding: "32px 16px", textAlign: "center", color: "var(--text-sub)", fontSize: "13px", fontStyle: "italic"}}>Sin expedientes en la bóveda</div>
                          ) : vaultPageItems.map((w) => {
                            const fullMatch = w.medical_history ? w.medical_history.match(/^\[ESTADO: (.*?)\] \[DOCS: (.*?)\] - (.*)$/) : null;
                            const partialMatch = w.medical_history ? w.medical_history.match(/^\[ESTADO: (.*?)\] - (.*)$/) : null;

                            let status = "N/A";
                            if (fullMatch) status = fullMatch[1];
                            else if (partialMatch) status = partialMatch[1];

                            const statusTone = getStatusTone(status);

                            return (
                              <div key={w.id} className="vault-card-item">
                                <div className="vault-card-top">
                                  <div className="vault-card-avatar">{w.first_name?.[0]}{w.last_name?.[0]}</div>
                                  <div className="vault-card-id">
                                    <div className="vault-card-name" title={`${w.first_name} ${w.last_name}`}>{w.first_name} {w.last_name}</div>
                                    <div className="vault-card-cedula">C.I. {w.cedula}</div>
                                  </div>
                                  <div className="vault-card-actions">
                                    {zippingWorkerId === w.id ? (
                                      <span className="btn-glass" title="Empaquetando carpeta completa..." style={{padding: "6px", cursor: "progress"}}>
                                        <Loader2 size={14} color="#2dd4bf" style={{animation: "spin 1s linear infinite"}} />
                                      </span>
                                    ) : (
                                      <button type="button" data-download-menu onClick={(e) => toggleDownloadMenu(w, e)} className="btn-interactive btn-glass btn-glass-icon" title="Acciones del expediente" aria-haspopup="menu" aria-expanded={Boolean(downloadMenu && downloadMenu.id === w.id)}>
                                        <MoreVertical size={14} color="#94a3b8" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                                <div className="vault-card-meta">
                                  <span className="vault-card-cargo" title={w.cargo || "Sin cargo registrado"}>{w.cargo || "Sin cargo registrado"}</span>
                                  <span className="vault-card-status" title={`Estatus: ${status}`} style={{color: statusTone.color, backgroundColor: statusTone.bg, border: `1px solid ${statusTone.border}`}}>• {status}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {recordsLoaded && vaultTotalPages > 1 && (
                      <div className="vault-pagination" style={{display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap", padding: "10px 16px", borderTop: "1px solid rgba(255, 255, 255, 0.1)", backgroundColor: "rgba(2, 6, 23, 0.65)", fontSize: "12px", color: "#94a3b8"}}>
                        <span style={{fontWeight: 600}}>Mostrando {vaultPageStart + 1}–{vaultPageStart + vaultPageItems.length} de {filteredWorkersList.length} expedientes</span>
                        <div style={{display: "flex", alignItems: "center", gap: "8px"}}>
                          <button type="button" className="btn-interactive btn-glass" onClick={() => setVaultPage(vaultPageSafe - 1)} disabled={vaultPageSafe <= 1} style={{padding: "6px 12px"}}>‹ Anterior</button>
                          <span style={{color: "#cbd5e1", fontWeight: 600}}>Página {vaultPageSafe} de {vaultTotalPages}</span>
                          <button type="button" className="btn-interactive btn-glass" onClick={() => setVaultPage(vaultPageSafe + 1)} disabled={vaultPageSafe >= vaultTotalPages} style={{padding: "6px 12px"}}>Siguiente ›</button>
                        </div>
                      </div>
                    )}
                  </div>

                  {downloadMenu && (() => {
                    const menuWorker = filteredWorkersList.find((item) => item.id === downloadMenu.id);
                    if (!menuWorker) return null;
                    const menuItemStyle = {width: "100%", justifyContent: "flex-start", fontSize: "12.5px"};
                    const menuSepStyle = {height: "1px", backgroundColor: "rgba(255, 255, 255, 0.08)", margin: "3px 6px"};
                    return (
                      <div data-download-menu className="vault-menu" style={{...styles.vaultMenu, top: `${downloadMenu.top}px`, right: `${downloadMenu.right}px`}}>
                        <span style={{fontSize: "11px", color: "#64748b", fontWeight: "bold", padding: "4px 10px 6px", borderBottom: "1px solid rgba(255, 255, 255, 0.08)", marginBottom: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>{menuWorker.first_name} {menuWorker.last_name}</span>
                        <button type="button" onClick={() => { setDownloadMenu(null); handleOpenDocs(menuWorker); }} className="btn-glass" style={menuItemStyle}><Paperclip size={14} color="#38bdf8" /> Archivos</button>
                        {user?.role === "ADMIN" && (
                          <button type="button" onClick={() => { setDownloadMenu(null); handleAuditWorker(menuWorker.id); }} className="btn-glass" disabled={auditingWorkerId === menuWorker.id} style={menuItemStyle}><Brain size={14} color="#0d9488" /> {auditingWorkerId === menuWorker.id ? "Analizando..." : "Análisis"}</button>
                        )}
                        <span style={menuSepStyle} />
                        <button type="button" onClick={() => { setDownloadMenu(null); handlePrintCard(menuWorker); }} className="btn-glass" style={menuItemStyle}><Printer size={14} color="#34d399" /> Imprimir Ficha</button>
                        <button type="button" onClick={() => { setDownloadMenu(null); handleExportIndividualPDF(menuWorker); }} className="btn-glass" style={menuItemStyle}><FileDown size={14} color="#f87171" /> Ficha en PDF</button>
                        <button type="button" onClick={() => { setDownloadMenu(null); handleDownloadDossier(menuWorker); }} className="btn-glass" disabled={zippingWorkerId !== null} style={menuItemStyle}><FolderArchive size={14} color="#2dd4bf" /> {zippingWorkerId === menuWorker.id ? "Empaquetando..." : "Carpeta Completa (.ZIP)"}</button>
                        {user?.role === "ADMIN" && (
                          <>
                            <span style={menuSepStyle} />
                            <button type="button" onClick={() => { setDownloadMenu(null); handleSelectEdit(menuWorker); }} className="btn-glass" style={menuItemStyle}><Edit size={14} color="#38bdf8" /> Editar</button>
                            <button type="button" onClick={() => { setDownloadMenu(null); handleDeleteWorker(menuWorker.id); }} className="btn-glass btn-danger" style={menuItemStyle}><Trash2 size={14} color="#f87171" /> Eliminar</button>
                          </>
                        )}
                      </div>
                    );
                  })()}

                  {noteTip && (() => {
                    const tipWorker = filteredWorkersList.find((item) => item.id === noteTip.id);
                    if (!tipWorker) return null;
                    return (
                      <div data-note-tip className="panel-expand vault-note-tip" onMouseEnter={cancelNoteClose} onMouseLeave={scheduleNoteClose} style={{...styles.vaultNoteTip, top: `${noteTip.top}px`, left: `${noteTip.left}px`}}>
                        <span style={{display: "block", fontSize: "10px", fontWeight: "bold", letterSpacing: "0.6px", textTransform: "uppercase", color: "#64748b", marginBottom: "5px"}}>Nota del expediente</span>
                        <span style={{display: "block", whiteSpace: "pre-wrap", wordBreak: "break-word"}}>{noteTip.text || "Sin observaciones registradas"}</span>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}

            {activeTab === "pdf_scans" && (
              <div style={styles.splitLayout} className={visorSelectedId ? "split-layout has-selection" : "split-layout"}>
                <div className="tab-enter left-col" style={styles.leftCol}>
                  <div tabIndex={-1} onKeyDown={handleVisorKeyDown} className="visor-panel medical-form" style={{...styles.medicalForm, backgroundColor: "rgba(15, 23, 42, 0.75)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)", border: "1px solid rgba(255, 255, 255, 0.12)"}}>
                    <h4 style={{...styles.sectionTitle, margin: 0, fontSize: "15px"}} className="section-title">
                      <FolderArchive size={18} color="#38bdf8" style={{marginRight: "8px"}} /> Selector de Expedientes
                    </h4>
                    <div className="searchBarWrapper" style={styles.searchBarWrapper}>
                      <Search size={16} className="searchIcon" style={styles.searchIcon} />
                      <input type="text" placeholder="Buscar por nombre o cédula..." value={visorSearch} onChange={(e) => setVisorSearch(e.target.value)} style={styles.searchInputField} className="input-interactive search-input" />
                    </div>
                    <p style={{margin: "0", color: "#64748b", fontSize: "11px", fontStyle: "italic"}}>Recorre la lista con las teclas ↑ y ↓</p>
                    <div style={{display: "flex", flexDirection: "column", gap: "8px", maxHeight: "540px", overflowY: "auto", paddingRight: "5px"}}>
                      {visorFilteredWorkers.length === 0 ? (
                        <p style={{margin: 0, color: "#64748b", fontSize: "13px", fontStyle: "italic", textAlign: "center"}}>Sin resultados en la bóveda.</p>
                      ) : visorFilteredWorkers.map((w) => {
                        const isSelected = visorSelectedId === w.id;
                        return (
                          <button key={w.id} type="button" ref={(el) => { visorItemRefs.current[w.id] = el; }} className="visor-item medical-card" data-selected={isSelected ? "true" : "false"} onClick={() => handleSelectVisorWorker(w)} style={{...styles.medicalCard, cursor: "pointer", textAlign: "left", padding: "14px", display: "flex", flexDirection: "column", gap: "6px", border: isSelected ? "2px solid #0052cc" : "1px solid rgba(255, 255, 255, 0.08)", backgroundColor: isSelected ? "rgba(0, 82, 204, 0.25)" : "rgba(30, 41, 59, 0.65)"}}>
                            <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px"}}>
                              <span style={{fontSize: "14px", fontWeight: "bold", color: "var(--text-main)"}}>{w.last_name}, {w.first_name}</span>
                              {isSelected && <span style={{...styles.patientIdBadge, backgroundColor: "#0052cc"}} className="patient-id-badge">Seleccionado</span>}
                            </div>
                            <div style={styles.detailRow} className="detail-row"><CreditCard size={14} color={isSelected ? "#93c5fd" : "#0d9488"} /> <span>{w.cedula}</span></div>
                            <div style={styles.detailRow} className="detail-row"><Briefcase size={14} color={isSelected ? "#93c5fd" : "#0d9488"} /> <span>{w.cargo || "Sin cargo registrado"}</span></div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <div key={visorSelectedId || "none"} className="tab-enter right-col" style={{...styles.rightCol, animationDelay: "90ms"}}>
                  {!visorSelectedWorker ? (
                    <div style={{...styles.placeholderBox, backgroundColor: "rgba(15, 23, 42, 0.75)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)", border: "1px dashed rgba(255, 255, 255, 0.15)", minHeight: "420px"}} className="placeholder-box">
                      <FolderArchive size={48} color="#475569" style={{marginBottom: "10px"}} />
                      <p style={{margin: "0 0 6px 0", color: "var(--text-main)", fontWeight: "bold", fontSize: "16px"}}>Visor de Documentos</p>
                      <p style={{margin: 0, color: "var(--text-sub)", fontSize: "14px"}}>Selecciona un expediente para consultar sus documentos.</p>
                    </div>
                  ) : (
                    <div style={{display: "flex", flexDirection: "column", gap: "16px", width: "100%"}}>
                      <button type="button" className="visor-back-btn btn-interactive btn-glass" onClick={() => setVisorSelectedId(null)}>
                        <ChevronLeft size={16} /> Volver a la lista de expedientes
                      </button>
                      <div style={{backgroundColor: "rgba(15, 23, 42, 0.75)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)", border: "1px solid rgba(255, 255, 255, 0.12)", borderRadius: "16px", overflow: "hidden", display: "flex", flexDirection: "column"}}>
                        <div style={{display: "flex", alignItems: "center", gap: "10px", padding: "10px 14px", borderBottom: "1px solid rgba(255, 255, 255, 0.08)", background: "linear-gradient(135deg, rgba(0, 82, 204, 0.32) 0%, rgba(15, 23, 42, 0.06) 75%)"}}>
                          <div style={{width: "40px", height: "40px", flexShrink: 0, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0, 82, 204, 0.4)", border: "1px solid rgba(147, 197, 253, 0.45)", color: "#93c5fd", fontSize: "14px", fontWeight: "bold", letterSpacing: "0.5px"}}>
                            {visorSelectedWorker.first_name?.[0]}{visorSelectedWorker.last_name?.[0]}
                          </div>
                          <div style={{display: "flex", flexDirection: "column", gap: "2px", minWidth: 0}}>
                            <h3 style={{margin: 0, fontSize: "15px", color: "#ffffff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"}} title={`${visorSelectedWorker.first_name} ${visorSelectedWorker.last_name}`}>{visorSelectedWorker.first_name} {visorSelectedWorker.last_name}</h3>
                            <span style={{display: "flex", alignItems: "center", gap: "5px", fontSize: "11px", color: "#38bdf8"}}><CreditCard size={11} /> C.I. {visorSelectedWorker.cedula}</span>
                          </div>
                          <span style={{marginLeft: "auto", flexShrink: 0, display: "inline-flex", alignItems: "center", fontSize: "11px", fontWeight: "bold", padding: "3px 10px", borderRadius: "999px", color: visorTone.color, backgroundColor: visorTone.bg, border: `1px solid ${visorTone.border}`}}>• {visorWorkStatus}</span>
                        </div>
                        <div style={{padding: "10px 14px", display: "flex", flexDirection: "column", gap: "0px"}}>
                          <div className="visor-data-grid" style={{display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "10px", width: "100%"}}>
                            <div className="visor-field" style={styles.visorField}>
                              <span style={styles.visorFieldLabel} title="Nombres"><User size={12} /> <span style={styles.visorFieldLabelText}>Nombres</span></span>
                              <span className="visor-field-value" title={visorSelectedWorker.first_name} style={{...styles.visorFieldValue, color: "#ffffff"}}>{visorSelectedWorker.first_name}</span>
                            </div>
                            <div className="visor-field" style={styles.visorField}>
                              <span style={styles.visorFieldLabel} title="Apellidos"><Users size={12} /> <span style={styles.visorFieldLabelText}>Apellidos</span></span>
                              <span className="visor-field-value" title={visorSelectedWorker.last_name} style={{...styles.visorFieldValue, color: "#ffffff"}}>{visorSelectedWorker.last_name}</span>
                            </div>
                            <div className="visor-field" style={styles.visorField}>
                              <span style={styles.visorFieldLabel} title="Cédula"><CreditCard size={12} /> <span style={styles.visorFieldLabelText}>Cédula</span></span>
                              <span className="visor-field-value" title={visorSelectedWorker.cedula} style={styles.visorFieldValue}>{visorSelectedWorker.cedula}</span>
                            </div>
                            <div className="visor-field" style={styles.visorField}>
                              <span style={styles.visorFieldLabel} title="Cargo"><Briefcase size={12} /> <span style={styles.visorFieldLabelText}>Cargo</span></span>
                              <span className="visor-field-value" title={visorSelectedWorker.cargo || "Sin cargo registrado"} style={styles.visorFieldValue}>{visorSelectedWorker.cargo || "Sin cargo registrado"}</span>
                            </div>
                            <div className="visor-field" style={styles.visorField}>
                              <span style={styles.visorFieldLabel} title="Teléfono"><Phone size={12} /> <span style={styles.visorFieldLabelText}>Teléfono</span></span>
                              {visorSelectedWorker.phone
                                ? <a href={`tel:${visorSelectedWorker.phone}`} title={visorSelectedWorker.phone} className="visor-field-value" style={{...styles.visorFieldValue, color: "#38bdf8", textDecoration: "none"}}>{visorSelectedWorker.phone}</a>
                                : <span className="visor-field-value" style={{...styles.visorFieldValue, color: "#94a3b8", fontStyle: "italic"}}>No registrado</span>}
                            </div>
                            <div className="visor-field" style={styles.visorField}>
                              <span style={styles.visorFieldLabel} title="Correo Electrónico"><Mail size={12} /> <span style={styles.visorFieldLabelText}>Correo Electrónico</span></span>
                              {visorSelectedWorker.email
                                ? <a href={`mailto:${visorSelectedWorker.email}`} title={visorSelectedWorker.email} className="visor-field-value" style={{...styles.visorFieldValue, color: "#38bdf8", textDecoration: "none"}}>{visorSelectedWorker.email}</a>
                                : <span className="visor-field-value" style={{...styles.visorFieldValue, color: "#94a3b8", fontStyle: "italic"}}>No registrado</span>}
                            </div>
                          </div>
                          <button type="button" onClick={() => handleDownloadDossier(visorSelectedWorker)} disabled={zippingWorkerId !== null}
                            style={{width: "100%", marginTop: "12px", padding: "8px 16px", fontSize: "12px", fontWeight: "500", borderRadius: "8px", justifyContent: "center", gap: "8px", opacity: zippingWorkerId ? 0.7 : 1}}
                            className="btn-interactive btn-glass" title="Descarga todos los escaneos del expediente (Cédula, Contrato, Seguro Social, etc.) junto con la Ficha de Personal en PDF">
                            {zippingWorkerId === visorSelectedWorker.id && <Loader2 size={14} color="#2dd4bf" style={{animation: "spin 1s linear infinite"}} />}
                            <FolderArchive size={14} color="#2dd4bf" /> {zippingWorkerId === visorSelectedWorker.id ? "Empaquetando la carpeta..." : "Descargar Carpeta Completa (.ZIP)"}
                          </button>
                        </div>
                      </div>
                      <div>
                        <h4 style={{...styles.sectionTitle, margin: "0 0 12px 0", fontSize: "15px", gap: "8px"}} className="section-title">
                          <Paperclip size={16} color="#38bdf8" /> Documentos Físicos del Expediente
                          <span style={{...styles.recordBadge, backgroundColor: "#0052cc"}} className="record-badge">{visorDocs.length} Archivo{visorDocs.length === 1 ? "" : "s"}</span>
                        </h4>
                        {visorLoading ? (
                          <div style={{...styles.placeholderBox, backgroundColor: "rgba(15, 23, 42, 0.75)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)", minHeight: "220px"}} className="placeholder-box">
                            <Clock size={32} color="#3b82f6" style={{animation: "spin 2s linear infinite"}} />
                            <p style={{margin: "10px 0 0 0", color: "var(--text-sub)", fontSize: "13px"}}>Cargando documentos del expediente...</p>
                          </div>
                        ) : visorDocs.length === 0 ? (
                          <div style={{...styles.placeholderBox, backgroundColor: "rgba(15, 23, 42, 0.75)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)", minHeight: "220px"}} className="placeholder-box">
                            <FolderArchive size={36} color="#475569" style={{marginBottom: "10px"}} />
                            <p style={{margin: 0, color: "var(--text-sub)", fontSize: "14px"}}>No hay documentos digitalizados en este expediente.</p>
                          </div>
                        ) : (
                          <div style={{display: "flex", flexDirection: "column", gap: "12px", maxHeight: "480px", overflowY: "auto", paddingRight: "5px"}}>
                            {visorDocs.map((doc) => {
                              const uploaderName = doc.uploader?.username || "Sistema";
                              const statusColor = doc.document_status === "COMPLETO" || doc.document_status === "digitalizado" ? "#10b981" : "#f59e0b";
                              return (
                                <div key={doc.id} style={{...styles.medicalCard, borderLeft: "4px solid #0052cc"}} className="card-interactive medical-card">
                                  <div style={styles.cardHeader} className="card-header">
                                    <div style={{display: "flex", alignItems: "center", gap: "10px"}}>
                                      <File size={18} color="#38bdf8" />
                                      <span style={styles.patientName} className="patient-name">{doc.file_name}</span>
                                    </div>
                                    <span style={{...styles.patientIdBadge, backgroundColor: "#0052cc"}} className="patient-id-badge">{doc.category}</span>
                                  </div>
                                  <div style={styles.cardDetails} className="card-details">
                                    <div style={styles.detailRow} className="detail-row"><CreditCard size={14} color="#0d9488" /> <span><strong>Carpeta:</strong> {doc.folder_number || "S/N"}</span></div>
                                    <div style={styles.detailRow} className="detail-row"><Clock size={14} color="#0d9488" /> <span><strong>Digitalizado el:</strong> {new Date(doc.uploaded_at).toLocaleDateString()}</span></div>
                                    <div style={styles.detailRow} className="detail-row"><User size={14} color="#0d9488" /> <span><strong>Subido por:</strong> {uploaderName}</span></div>
                                  </div>
                                  <div style={styles.cardActionsBar} className="card-actions-bar">
                                    <span style={{display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: "bold", color: statusColor}}>
                                      <CheckCircle size={14} /> {doc.document_status}
                                    </span>
                                    <div style={{display: "flex", gap: "6px"}}>
                                      {doc.file_path && (
                                        <button type="button" onClick={() => handleOpenPreview(doc)} style={{...styles.btnDocLink, border: "none", fontFamily: "inherit"}} className="btn-interactive btn-doc-link"><Eye size={14} /> Ver</button>
                                      )}
                                      {user?.role === "ADMIN" && (
                                        <>
                                          <button type="button" onClick={() => handleOpenEditDoc(doc)} style={styles.btnActionIcon} className="btn-interactive btn-info btn-action-icon" title="Editar Metadata"><Edit size={14} /></button>
                                          <button type="button" onClick={() => handleDeleteGlobalDocument(doc.id)} style={styles.btnActionIcon} className="btn-interactive btn-danger btn-action-icon" title="Eliminar Documento"><Trash2 size={14} /></button>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PESTAÑA 2: ESTADÍSTICAS DASHBOARD CON ANIMACIONES SVG */}
            {activeTab === "stats" && (
              <div style={{display: "flex", flexDirection: "column", gap: "20px"}}>
                {!recordsLoaded ? (
                  <div style={styles.placeholderBox} className="placeholder-box"><Loader2 size={32} color="#38bdf8" style={{animation: "spin 1s linear infinite"}} /><p style={{margin: "14px 0 0", color: "var(--text-sub)", fontWeight: "bold"}}>Cargando estadísticas desde la base de datos...</p></div>
                ) : statsData.total === 0 ? (
                  <div style={styles.placeholderBox} className="placeholder-box"><ChartColumn size={40} color="#334155" style={{marginBottom: "10px"}} /><p style={{margin: 0, color: "var(--text-sub)", fontWeight: "bold"}}>No hay expedientes registrados</p></div>
                ) : (
                  <>
                    <div style={{display: "flex", justifyContent: "center"}}>
                      <div className="tab-enter" style={{display: "flex", alignItems: "center", gap: "18px", backgroundColor: "var(--bg-app)", border: "1px dashed var(--border-color)", borderRadius: "12px", padding: "16px 30px"}}>
                        <Database size={30} color="#0d9488" />
                        <span style={{fontSize: "34px", fontWeight: 800, lineHeight: 1, color: "var(--text-main)"}}>{statsData.total}</span>
                        <span style={{width: "1px", height: "36px", backgroundColor: "var(--border-color)"}} />
                        <span style={{fontSize: "11px", fontWeight: "bold", letterSpacing: "0.6px", textTransform: "uppercase", color: "var(--text-sub)", lineHeight: 1.6, maxWidth: "260px"}}>Expedientes almacenados en la base de datos</span>
                      </div>
                    </div>

                    <div style={{display: "flex", flexWrap: "wrap", gap: "20px", width: "100%"}}>
                      <BarChartTable title="Demografía Laboral" rows={barLaboral} delay={120} />
                      <BarChartTable title="Estado Físico del Archivo" rows={barDocumental} delay={240} />
                    </div>
                  </>
                )}
              </div>
            )}

            {activeTab === "settings" && user?.role === "ADMIN" && (
              <div style={{display: "flex", flexDirection: "column", gap: "18px", width: "100%"}}>
                <div className="tab-enter" style={{display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px"}}>
                  <div>
                    <h2 style={{color: "var(--text-main)", margin: 0, fontSize: "20px", display: "flex", alignItems: "center", gap: "10px"}}><Settings size={22} color="#0d9488" /> Centro de Administración</h2>
                    <p style={{color: "var(--text-sub)", margin: "6px 0 0 0", fontSize: "13px"}}>Respaldo de continuidad, altas de usuario y control de accesos en un solo panel.</p>
                  </div>
                  <button onClick={checkSystemStatus} className="btn-interactive btn-glass" title="Volver a verificar D1 y B2"><RefreshCw size={14} color="#38bdf8" /> Verificar servicios</button>
                </div>

                {userSuccessMsg && <div style={styles.alertSuccess} className="alert-success">{userSuccessMsg}</div>}

                <div className="tab-enter split-layout" style={{...styles.splitLayout, animationDelay: "90ms"}}>
                  <div style={styles.leftCol} className="left-col">
                    <div style={{display: "flex", flexDirection: "column", gap: "18px", width: "100%"}}>
                      <div style={styles.adminCard} className="admin-card">
                        <h3 style={styles.adminCardTitle}><Database size={18} color="#0d9488" /> Respaldo y Continuidad</h3>
                        <div style={{display: "flex", flexDirection: "column", gap: "8px"}}>
                          {[{ key: "d1", label: "D1 · Base de datos", icon: <Database size={14} color="#38bdf8" /> }, { key: "b2", label: "B2 · Almacenamiento", icon: <HardDrive size={14} color="#38bdf8" /> }].map((svc) => {
                            const meta = SYS_STATUS_META[systemStatus[svc.key]] || SYS_STATUS_META.check;
                            return (
                              <div key={svc.key} style={{display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", padding: "10px 12px", borderRadius: "8px", backgroundColor: "rgba(255, 255, 255, 0.04)", border: "1px solid rgba(255, 255, 255, 0.08)"}}>
                                <span style={{display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#cbd5e1"}}>{svc.icon} {svc.label}</span>
                                <span style={{fontSize: "11px", fontWeight: "bold", padding: "3px 10px", borderRadius: "999px", color: meta.color, backgroundColor: meta.bg, border: `1px solid ${meta.border}`}}>{meta.label}</span>
                              </div>
                            );
                          })}
                        </div>
                        <div style={{display: "flex", alignItems: "center", gap: "8px"}}>
                          <span style={{fontSize: "11px", color: "var(--text-sub)", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.5px"}}>Formato</span>
                          {["sql", "json"].map((fmt) => (
                            <button key={fmt} type="button" onClick={() => setBackupFormat(fmt)} className="btn-interactive"
                              style={{padding: "4px 12px", fontSize: "11px", fontWeight: "bold", borderRadius: "999px", cursor: "pointer",
                                border: `1px solid ${backupFormat === fmt ? "rgba(13, 148, 136, 0.55)" : "rgba(255, 255, 255, 0.15)"}`,
                                backgroundColor: backupFormat === fmt ? "rgba(13, 148, 136, 0.25)" : "transparent",
                                color: backupFormat === fmt ? "#ffffff" : "#94a3b8"}}>{fmt.toUpperCase()}</button>
                          ))}
                        </div>
                        <button onClick={handleExportBackup} disabled={backupLoading} className="btn-interactive"
                          style={{...styles.btnPrimary, backgroundColor: "#0d9488", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", fontSize: "14px", opacity: backupLoading ? 0.7 : 1}}>
                          <FileDown size={16} /> {backupLoading ? "Generando respaldo..." : "Exportar Respaldo SQL / JSON"}
                        </button>
                        <p style={{margin: 0, fontSize: "12px", color: "var(--text-sub)", lineHeight: "1.5"}}>
                          {backupFormat === "sql"
                            ? "Archivo .sql con el esquema y todas las filas: restaura con wrangler d1 execute sad_th_db --remote --file <archivo>."
                            : "Archivo .json con las tablas users, workers y worker_documents (esquema + datos) para migraciones externas."}
                        </p>
                      </div>

                      <div style={styles.adminCard} className="admin-card">
                        <h3 style={styles.adminCardTitle}><UserPlus size={18} color="#0d9488" /> Crear Nuevo Usuario</h3>
                        <form onSubmit={handleCreateUser} style={{display: "flex", flexDirection: "column", gap: "12px"}}>
                          <div style={styles.inputGroup} className="input-group">
                            <label style={styles.inputLabel} className="input-label">Nombre de usuario</label>
                            <input type="text" value={newUserName} onChange={(e) => setNewUserName(e.target.value)} style={styles.formInput} className="input-interactive form-input" required />
                          </div>
                          <div style={styles.inputGroup} className="input-group">
                            <label style={styles.inputLabel} className="input-label">Clave de acceso</label>
                            <input type="password" value={newUserPassword} onChange={(e) => setNewUserPassword(e.target.value)} style={styles.formInput} className="input-interactive form-input" required />
                          </div>
                          <div style={styles.inputGroup} className="input-group">
                            <label style={styles.inputLabel} className="input-label">Rol</label>
                            <GlassSelect value={newUserRole} onChange={setNewUserRole} options={[{ value: "GUEST", label: "GUEST" }, { value: "ADMIN", label: "ADMIN" }]} />
                          </div>
                          <button type="submit" style={{...styles.btnPrimary, backgroundColor: "#0d9488", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", fontSize: "14px"}} className="btn-interactive"><Plus size={16} /> Crear Usuario</button>
                        </form>
                      </div>
                    </div>
                  </div>

                  <div style={styles.rightCol} className="right-col">
                    <div style={styles.adminCard} className="admin-card">
                      <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px"}}>
                        <h3 style={styles.adminCardTitle}><Users size={18} color="#0d9488" /> Directorio de Usuarios y Accesos</h3>
                        <span style={styles.recordBadge} className="record-badge">{systemUsers.length} Usuario{systemUsers.length === 1 ? "" : "s"}</span>
                      </div>
                      <div className="admin-table-wrap" style={{border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "10px", overflow: "hidden"}}>
                        <div style={styles.adminTableHead} className="admin-table-head">
                          <span>Usuario</span>
                          <span>Rol</span>
                          <span>Estado</span>
                          <span style={{textAlign: "right"}}>Acciones</span>
                        </div>
                        {usersLoading ? (
                          <p style={{margin: 0, padding: "20px 15px", color: "var(--text-sub)", fontSize: "13px", fontStyle: "italic", textAlign: "center"}}>Cargando directorio de usuarios...</p>
                        ) : systemUsers.length === 0 ? (
                          <p style={{margin: 0, padding: "20px 15px", color: "var(--text-sub)", fontSize: "13px", fontStyle: "italic", textAlign: "center"}}>No hay usuarios registrados.</p>
                        ) : systemUsers.map((su) => {
                          const roleBadge = ROLES_BADGE[su.role] || ROLES_BADGE.GUEST;
                          const isRowExpanded = Boolean(editingUser && editingUser.id === su.id);
                          return (
                            <div key={su.id} style={{borderTop: "1px solid rgba(255, 255, 255, 0.06)"}}>
                              <div style={styles.adminTableRow} className="admin-table-row">
                                <span style={{display: "flex", alignItems: "center", gap: "8px", color: "var(--text-main)", fontSize: "13px", fontWeight: "600", minWidth: 0}}>
                                  {su.id === user.id ? <CheckCircle size={15} color="#34d399" /> : <User size={15} color="#94a3b8" />}
                                  <span style={{overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>{su.username}</span>
                                </span>
                                <span><span style={{...styles.userRoleBadge, backgroundColor: roleBadge.bg, color: roleBadge.color, border: `1px solid ${roleBadge.border}`}}>{su.role}</span></span>
                                <span><span style={{fontSize: "10px", padding: "2px 8px", borderRadius: "999px", fontWeight: "bold", color: su.is_active ? "#34d399" : "#f87171", backgroundColor: su.is_active ? "rgba(16, 185, 129, 0.12)" : "rgba(239, 68, 68, 0.12)", border: `1px solid ${su.is_active ? "rgba(16, 185, 129, 0.3)" : "rgba(239, 68, 68, 0.3)"}`}}>{su.is_active ? "Activo" : "Inactivo"}</span></span>
                                <span style={{display: "flex", gap: "6px", justifyContent: "flex-end"}}>
                                  <button onClick={() => isRowExpanded ? handleCloseEditUser() : handleOpenEditUser(su)} className="btn-interactive btn-glass btn-glass-icon" title={isRowExpanded ? "Cerrar edición" : "Editar usuario y permisos granulares"}><Edit size={14} color={isRowExpanded ? "#34d399" : "#38bdf8"} /></button>
                                  <button onClick={() => handleDeleteUser(su.id)} className="btn-interactive btn-glass btn-glass-icon" title="Eliminar usuario" style={{opacity: su.id === user.id ? 0.35 : 1}} disabled={su.id === user.id}><Trash2 size={14} color="#f87171" /></button>
                                </span>
                              </div>
                              {isRowExpanded && (
                                <form onSubmit={handleUpdateUser} className="panel-expand admin-edit-panel" style={styles.adminEditPanel}>
                                  <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px"}}>
                                    <strong style={{display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "#ffffff"}}><Edit size={14} color="#5eead4" /> Editando: {editingUser.username}</strong>
                                    <button type="button" onClick={handleCloseEditUser} className="btn-interactive btn-glass btn-glass-icon" title="Cerrar subpanel de edición"><X size={14} /></button>
                                  </div>
                                  <div style={{display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px"}}>
                                    <div style={styles.inputGroup} className="input-group">
                                      <label style={{fontSize: "11px", color: "var(--text-sub)"}}>Nombre de usuario</label>
                                      <input type="text" value={editUserName} onChange={(e) => setEditUserName(e.target.value)} style={styles.formInput} className="input-interactive form-input" required />
                                    </div>
                                    <div style={styles.inputGroup} className="input-group">
                                      <label style={{fontSize: "11px", color: "var(--text-sub)"}}>Nueva contraseña</label>
                                      <input type="password" value={editUserPassword} onChange={(e) => setEditUserPassword(e.target.value)} style={styles.formInput} className="input-interactive form-input" placeholder="Sin cambios si se deja en blanco" />
                                    </div>
                                    <div style={styles.inputGroup} className="input-group">
                                      <label style={{fontSize: "11px", color: "var(--text-sub)"}}>Rol</label>
                                      <GlassSelect value={editUserRole} onChange={setEditUserRole} options={[{ value: "GUEST", label: "GUEST" }, { value: "ADMIN", label: "ADMIN" }]} />
                                    </div>
                                  </div>
                                  {editUserRole === "GUEST" && (
                                    <div style={{display: "flex", flexDirection: "column", gap: "12px"}}>
                                      <div>
                                        <label style={{fontSize: "12px", color: "var(--text-sub)", fontWeight: "bold"}}>Pestañas permitidas</label>
                                        <div style={{display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "8px"}}>
                                          {ALL_TABS_OPTIONS.map((t) => {
                                            const checked = editUserTabs.includes(t.id);
                                            return (
                                              <label key={t.id} style={{display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", padding: "6px 10px", borderRadius: "6px", cursor: "pointer", color: checked ? "#ffffff" : "#94a3b8", backgroundColor: checked ? "rgba(13, 148, 136, 0.15)" : "rgba(255, 255, 255, 0.05)", border: `1px solid ${checked ? "rgba(13, 148, 136, 0.5)" : "rgba(255, 255, 255, 0.1)"}`}}>
                                                <input type="checkbox" checked={checked} onChange={() => toggleEditUserTab(t.id)} />
                                                {t.label}
                                              </label>
                                            );
                                          })}
                                        </div>
                                      </div>
                                      <div>
                                        <label style={{fontSize: "12px", color: "var(--text-sub)", fontWeight: "bold"}}>Estatus laborales permitidos</label>
                                        <div style={{display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "8px"}}>
                                          {ALL_WORK_STATUS_OPTIONS.map((s) => {
                                            const checked = editUserWorkStatuses.includes(s);
                                            return (
                                              <label key={s} style={{display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", padding: "6px 10px", borderRadius: "6px", cursor: "pointer", color: checked ? "#ffffff" : "#94a3b8", backgroundColor: checked ? "rgba(13, 148, 136, 0.15)" : "rgba(255, 255, 255, 0.05)", border: `1px solid ${checked ? "rgba(13, 148, 136, 0.5)" : "rgba(255, 255, 255, 0.1)"}`}}>
                                                <input type="checkbox" checked={checked} onChange={() => toggleEditUserWorkStatus(s)} />
                                                {s}
                                              </label>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                  <div style={{display: "flex", gap: "10px"}}>
                                    <button type="button" onClick={handleCloseEditUser} className="btn-interactive btn-glass" style={{flex: 1, justifyContent: "center"}}>Cancelar</button>
                                    <button type="submit" style={{...styles.btnPrimary, flex: 2, backgroundColor: "#0d9488", fontSize: "14px"}} className="btn-interactive">Guardar Cambios</button>
                                  </div>
                                </form>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <p style={{margin: 0, fontSize: "12px", color: "var(--text-sub)", lineHeight: "1.5"}}>Al pulsar <strong>Editar</strong> se despliega el subpanel de permisos granulares: pestañas visibles y estatus laborales permitidos para usuarios <strong>GUEST</strong>.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* PESTAÑA 4: IA CHAT */}
            {activeTab === "ai" && (
              <div style={styles.aiContainer} className="ai-container">
                <div style={styles.aiHeader} className="ai-header">
                  <Bot size={32} color="#0d9488" />
                  <div>
                    <h3 style={{margin: 0}}>Asistente de Gestión de Archivo SAD-TH</h3>
                    <p style={{margin: "3px 0 0 0", color: "var(--text-sub)", fontSize: "14px"}}>Consultor experto en organización e interpretación de leyes laborales.</p>
                  </div>
                </div>
                <div style={styles.chatWrapper} className="chat-wrapper">
                  {chatHistory.length === 0 ? (
                    <div style={{display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", opacity: 0.5}}>
                      <Bot size={48} color="#0d9488" />
                      <p style={{marginTop: "10px"}}>Pregúntame sobre gestión de archivo...</p>
                    </div>
                  ) : (
                    chatHistory.map((msg, index) => (
                      <div key={index} style={{ ...styles.chatBubble, alignSelf: msg.role === "user" ? "flex-end" : "flex-start", backgroundColor: msg.role === "user" ? "#0d9488" : "#334155" }} className="chat-bubble">
                        <strong style={{fontSize: "12px", color: msg.role === "user" ? "#ccfbf1" : "#cbd5e1", display: "block", marginBottom: "4px"}}>{msg.role === "user" ? "Tú" : "IA"}</strong>
                        <p style={{ margin: 0, fontSize: "14px", whiteSpace: "pre-line" }}>{msg.text}</p>
                      </div>
                    ))
                  )}
                  {aiLoading && <div style={{...styles.chatBubble, alignSelf: "flex-start", backgroundColor: "#334155"}} className="chat-bubble"><span style={{fontSize: "13px", color: "#94a3b8"}}>Pensando...</span></div>}
                </div>
                <form onSubmit={handleSendAiMessage} style={styles.chatForm} className="chat-form">
                  <input type="text" placeholder="Ej: ¿Cuáles son las reglas de conservación?" value={aiMessage} onChange={(e) => setAiMessage(e.target.value)} style={styles.chatInput} className="input-interactive chat-input" disabled={aiLoading} />
                  <button type="submit" style={styles.chatSubmitBtn} className="btn-interactive chat-submit-btn" disabled={aiLoading}><Send size={18} /></button>
                </form>
              </div>
            )}

          </div>
        )}
      </div>
    </>
  );
}

// === ESTILOS CSS IN-JS ===
const styles = {
  appContainer: { fontFamily: "'Inter', sans-serif", backgroundColor: "transparent", color: "var(--text-main)", minHeight: "100vh", display: "flex", flexDirection: "row", alignItems: "stretch", padding: 0, boxSizing: "border-box" },
  loginWrapper: { display: "flex", alignItems: "center", justifyContent: "center", flex: 1, width: "100%", maxWidth: "400px" },
  loginCard: { backgroundColor: "var(--bg-card)", padding: "40px 30px", borderRadius: "16px", width: "100%", display: "flex", flexDirection: "column", gap: "20px" },
  loginHeader: { textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" },
  logoIconBg: { backgroundColor: "var(--bg-app)", padding: "12px", borderRadius: "50%", display: "flex" },
  loginTitle: { margin: 0, fontSize: "28px", fontWeight: "900", color: "var(--text-main)" },
  loginSubtitle: { margin: 0, fontSize: "12px", color: "var(--text-sub)" },
  inputGroup: { display: "flex", flexDirection: "column", gap: "6px" },
  inputLabel: { fontSize: "13px", color: "var(--text-sub)", fontWeight: "600" },
  formInput: { width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid rgba(255, 255, 255, 0.12)", backgroundColor: "rgba(30, 41, 59, 0.6)", color: "#fff", boxSizing: "border-box", fontSize: "14px" },
  btnPrimary: { width: "100%", padding: "12px", backgroundColor: "#0052cc", color: "#fff", border: "none", borderRadius: "8px", fontSize: "15px", fontWeight: "700", cursor: "pointer" },
  
  dashboardContainer: { width: "100%", maxWidth: "100%", minWidth: 0, flex: "1 1 auto", minHeight: "100vh", backgroundColor: "rgba(15, 23, 42, 0.8)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)", border: "none", borderRadius: 0, padding: "22px 26px", boxSizing: "border-box", boxShadow: "none", position: "relative" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid rgba(255, 255, 255, 0.1)", paddingBottom: "20px", marginBottom: "20px" },
  brandText: { fontSize: "18px", fontWeight: "800", color: "var(--text-main)" },
  userInfo: { display: "flex", alignItems: "center", gap: "12px" },
  avatar: { backgroundColor: "var(--bg-app)", padding: "8px", borderRadius: "50%" },
  userDetail: { display: "flex", flexDirection: "column" },
  userName: { fontSize: "13px", fontWeight: "bold" },
  userRoleBadge: { fontSize: "10px", backgroundColor: "#0052cc", padding: "2px 6px", borderRadius: "4px", color: "#fff", fontWeight: "bold" },
  btnLogout: { backgroundColor: "transparent", border: "none", color: "var(--text-sub)", cursor: "pointer", padding: "6px" },

  splitLayout: { display: "grid", gridTemplateColumns: "35fr 65fr", gap: "25px", alignItems: "start", width: "100%" },
  leftCol: { display: "flex", flexDirection: "column" },
  rightCol: { display: "flex", flexDirection: "column", width: "100%", minWidth: 0 }, 

  adminCard: { width: "100%", boxSizing: "border-box", backgroundColor: "rgba(30, 41, 59, 0.65)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "14px", padding: "20px", display: "flex", flexDirection: "column", gap: "14px" },
  adminCardTitle: { margin: 0, fontSize: "15px", color: "var(--text-main)", fontWeight: "700", display: "flex", alignItems: "center", gap: "8px" },
  adminTableHead: { display: "grid", gridTemplateColumns: "2fr 0.9fr 0.9fr auto", gap: "10px", padding: "10px 15px", backgroundColor: "rgba(255, 255, 255, 0.04)", color: "var(--text-sub)", fontSize: "11px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.5px" },
  adminTableRow: { display: "grid", gridTemplateColumns: "2fr 0.9fr 0.9fr auto", gap: "10px", alignItems: "center", padding: "12px 15px" },
  adminEditPanel: { display: "flex", flexDirection: "column", gap: "12px", padding: "14px", margin: "0 12px 12px", backgroundColor: "rgba(13, 148, 136, 0.07)", border: "1px solid rgba(13, 148, 136, 0.3)", borderRadius: "10px" },
  
  sectionTitle: { margin: "0 0 15px 0", fontSize: "16px", color: "var(--text-main)", display: "flex", alignItems: "center" },
  medicalForm: { backgroundColor: "rgba(15, 23, 42, 0.65)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", border: "1px solid rgba(255, 255, 255, 0.1)", padding: "20px", borderRadius: "12px", display: "flex", flexDirection: "column", gap: "12px" },
  grid2Col: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" },
  inputWithIcon: { position: "relative", width: "100%" },
  innerIcon: { position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "#94a3b8", pointerEvents: "none" },
  guestAlert: { backgroundColor: "rgba(15, 23, 42, 0.75)", padding: "20px", borderRadius: "12px", textAlign: "center", color: "#cbd5e1", border: "1px solid rgba(255, 255, 255, 0.12)" },

  recordBadge: { fontSize: "12px", backgroundColor: "#0d9488", color: "#fff", padding: "2px 8px", borderRadius: "12px", fontWeight: "normal" },
  btnLoadRecords: { display: "flex", alignItems: "center", justifyContent: "center", padding: "8px 26px", minWidth: "175px", backgroundColor: "#1e40af", color: "#fff", border: "1px solid #2563eb", borderRadius: "6px", fontSize: "13px", fontWeight: "bold", cursor: "pointer", boxShadow: "0 2px 6px rgba(30, 64, 175, 0.45)" },
  searchBarWrapper: { position: "relative", width: "100%" },
  searchIcon: { position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#64748b", zIndex: 2, pointerEvents: "none" },
  searchInputField: { width: "100%", padding: "10px 10px 10px 35px", borderRadius: "8px", border: "1px solid var(--border-color)", backgroundColor: "var(--bg-input)", color: "var(--text-main)", fontSize: "13.5px", boxSizing: "border-box" },

  vaultToolbar: { display: "flex", alignItems: "center", gap: "14px", width: "100%", flexWrap: "wrap" },
  vaultCard: { width: "100%", boxSizing: "border-box", backgroundColor: "rgba(15, 23, 42, 0.75)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)", borderRadius: "12px", border: "1px solid rgba(255, 255, 255, 0.1)", overflow: "hidden" },
  vaultScroll: { maxHeight: "560px", overflowY: "auto", overflowX: "auto" },
  vaultTable: { width: "100%" },
  vaultHead: { position: "sticky", top: 0, zIndex: 3, display: "grid", gridTemplateColumns: VAULT_COLUMNS, gap: "12px", padding: "12px 16px", backgroundColor: "rgba(2, 6, 23, 0.98)", borderBottom: "1px solid rgba(255, 255, 255, 0.12)", color: "var(--text-sub)", fontSize: "11px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.6px" },
  vaultRow: { display: "grid", gridTemplateColumns: VAULT_COLUMNS, gap: "12px", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid rgba(255, 255, 255, 0.1)" },
  vaultMenu: { position: "absolute", zIndex: 9999, minWidth: "230px", padding: "6px", display: "flex", flexDirection: "column", gap: "4px", backgroundColor: "rgba(15, 23, 42, 0.97)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)", border: "1px solid rgba(255, 255, 255, 0.12)", borderRadius: "10px", boxShadow: "0 18px 40px rgba(0, 0, 0, 0.45)" },
  vaultNoteTip: { position: "absolute", zIndex: 9998, maxWidth: "280px", minWidth: "180px", padding: "10px 12px", backgroundColor: "rgba(15, 23, 42, 0.98)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)", border: "1px solid rgba(255, 255, 255, 0.12)", borderRadius: "10px", boxShadow: "0 18px 40px rgba(0, 0, 0, 0.45)", fontSize: "12.5px", lineHeight: "1.5", color: "#cbd5e1", cursor: "default" },
  placeholderBox: { display: "flex", flexDirection: "column", alignItems: "center", padding: "40px 20px", border: "1px dashed var(--border-color)", borderRadius: "12px", backgroundColor: "var(--bg-app)" },
  medicalCard: { backgroundColor: "rgba(30, 41, 59, 0.65)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)", border: "1px solid rgba(255, 255, 255, 0.08)", padding: "18px", borderRadius: "12px" },
  cardHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" },
  patientName: { margin: 0, fontSize: "16px", color: "var(--text-main)", fontWeight: "bold" },
  patientIdBadge: { fontSize: "11px", padding: "2px 8px", borderRadius: "12px", color: "#fff", fontWeight: "bold" },
  visorField: { display: "flex", flexDirection: "column", gap: "2px", padding: "8px 14px", minWidth: 0 },
  visorFieldLabel: { display: "flex", alignItems: "center", gap: "6px", fontSize: "10px", fontWeight: 500, letterSpacing: "0.05em", textTransform: "uppercase", color: "#94a3b8", minWidth: 0, overflow: "hidden", whiteSpace: "nowrap" },
  visorFieldLabelText: { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  visorFieldValue: { fontSize: "14px", fontWeight: 500, color: "#f1f5f9", margin: 0, lineHeight: "1.3", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  cardDetails: { display: "flex", flexDirection: "column", gap: "6px" },
  detailRow: { display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "var(--text-sub)" },
  historyBox: { backgroundColor: "var(--bg-card)", padding: "10px", borderRadius: "6px", marginTop: "8px" },
  
  cardActionsBar: { display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "15px", paddingTop: "12px", borderTop: "1px solid var(--border-color)" },
  btnActionSecondary: { display: "flex", alignItems: "center", gap: "6px", padding: "6px 10px", backgroundColor: "#334155", color: "#fff", border: "none", borderRadius: "6px", fontSize: "12px", cursor: "pointer" },
  btnActionIcon: { padding: "6px", backgroundColor: "#334155", color: "#94a3b8", border: "none", borderRadius: "6px", cursor: "pointer", display: "flex" },

  modalOverlay: { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.75)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 9999, backdropFilter: "blur(4px)" },
  alertSuccess: { backgroundColor: "rgba(16, 185, 129, 0.15)", border: "1px solid #10b981", color: "#6ee7b7", padding: "10px 15px", borderRadius: "8px", fontSize: "13px", fontWeight: "bold", marginBottom: "10px" },
  alertError: { backgroundColor: "rgba(239, 68, 68, 0.15)", border: "1px solid #ef4444", color: "#fca5a5", padding: "10px 15px", borderRadius: "8px", fontSize: "13px", fontWeight: "bold" },
  modalContent: { backgroundColor: "rgba(15, 23, 42, 0.9)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", padding: "25px", borderRadius: "16px", width: "90%", maxWidth: "550px", border: "1px solid rgba(255, 255, 255, 0.15)", boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.8)", display: "flex", flexDirection: "column", gap: "15px" },
  modalHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-color)", paddingBottom: "15px" },
  modalTitle: { margin: 0, color: "var(--text-main)", fontSize: "18px", fontWeight: "bold" },
  btnDocLink: { display: "flex", alignItems: "center", gap: "6px", padding: "6px 12px", backgroundColor: "#0ea5e9", color: "#fff", textDecoration: "none", borderRadius: "6px", fontSize: "12px", fontWeight: "bold" },
  previewZoomBtn: { display: "flex", alignItems: "center", justifyContent: "center", padding: "5px", backgroundColor: "transparent", border: "none", borderRadius: "6px", color: "#93c5fd", cursor: "pointer" },

  aiContainer: { display: "flex", flexDirection: "column", gap: "20px" },
  aiHeader: { display: "flex", alignItems: "center", gap: "15px", backgroundColor: "var(--bg-app)", padding: "15px", borderRadius: "12px" },
  chatWrapper: { height: "350px", backgroundColor: "var(--bg-app)", borderRadius: "12px", padding: "20px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "15px" },
  chatBubble: { maxWidth: "75%", padding: "12px 16px", borderRadius: "12px", color: "#fff" },
  chatForm: { display: "flex", gap: "10px" },
  chatInput: { flex: 1, padding: "14px", backgroundColor: "var(--bg-input)", color: "var(--text-main)", border: "1px solid var(--border-color)", borderRadius: "8px" },
  chatSubmitBtn: { backgroundColor: "#0d9488", color: "#fff", border: "none", borderRadius: "8px", padding: "0 20px", cursor: "pointer" }
};

export default App;