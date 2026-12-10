import React from 'react';
import { Car, Globe, Mail, Network, ShieldCheck, Stethoscope, Truck } from 'lucide-react';

const BASE = 'w-10 h-10 rounded-xl text-white flex items-center justify-center shadow-sm flex-shrink-0';

interface IconSpec {
  className: string;
  content: React.ReactNode;
}

const ICONS: Record<string, IconSpec> = {
  line: { className: 'bg-[#06C755] font-extrabold text-xs', content: 'LINE' },
  facebook: { className: 'bg-[#1877F2] font-extrabold text-base', content: 'f' },
  instagram: {
    className: 'bg-gradient-to-tr from-[#FD1D1D] via-[#E1306C] to-[#405DE6] font-bold text-xs',
    content: 'IG',
  },
  tiktok: { className: 'bg-black font-extrabold text-xs', content: 'TT' },
  whatsapp: { className: 'bg-[#25D366] font-extrabold text-xs', content: 'WA' },
  '3cx': { className: 'bg-blue-600 font-bold text-xs', content: '3CX' },
  email: { className: 'bg-slate-700 font-bold text-xs', content: <Mail className="w-4 h-4" /> },
  web: { className: 'bg-teal-600 font-bold text-xs', content: <Globe className="w-4 h-4" /> },
  hospital: { className: 'bg-emerald-600 font-bold text-xs', content: <Stethoscope className="w-4 h-4" /> },
  shield: { className: 'bg-teal-600 font-bold text-xs', content: <ShieldCheck className="w-4 h-4" /> },
  truck: { className: 'bg-blue-600 font-bold text-xs', content: <Truck className="w-4 h-4" /> },
  car: { className: 'bg-amber-600 font-bold text-xs', content: <Car className="w-4 h-4" /> },
};

const DEFAULT_ICON: IconSpec = { className: 'bg-brand font-bold text-xs', content: <Network className="w-4 h-4" /> };

export const ConnectorIcon: React.FC<{ iconName: string }> = ({ iconName }) => {
  const spec = ICONS[iconName] || DEFAULT_ICON;
  return <div className={`${BASE} ${spec.className}`}>{spec.content}</div>;
};
