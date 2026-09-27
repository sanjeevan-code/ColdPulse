import React from 'react';
import { Menu, ShieldCheck, User, Sparkles } from 'lucide-react';
import { useCampaign } from '../../context/CampaignContext';
import { Button } from '../common/Button';
import { useNavigate } from 'react-router-dom';

interface TopbarProps {
  onMobileMenuClick: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onMobileMenuClick }) => {
  const { testWhatsAppConnection } = useCampaign();
  const navigate = useNavigate();

  return (
    <header className="h-16 bg-white border-b border-gray-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
      <div className="flex items-center gap-3">
        <button
          onClick={onMobileMenuClick}
          className="md:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-xl"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            ColdPulse Production Server
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={testWhatsAppConnection}>
          Gateway Status
        </Button>

        <Button
          variant="primary"
          size="sm"
          icon={<Sparkles className="w-4 h-4" />}
          onClick={() => navigate('/compose')}
        >
          New Campaign
        </Button>

        <div className="h-6 w-px bg-gray-200 mx-1 hidden sm:block" />

        <button
          onClick={() => navigate('/settings')}
          className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-gray-100 transition-colors text-left"
        >
          <div className="w-8 h-8 rounded-full bg-gray-900 text-white flex items-center justify-center text-xs font-bold shadow-2xs">
            <User className="w-4 h-4" />
          </div>
          <div className="hidden lg:block">
            <p className="text-xs font-semibold text-gray-900 leading-tight">Admin User</p>
            <p className="text-[10px] text-gray-500">Watobot API Configured</p>
          </div>
        </button>
      </div>
    </header>
  );
};
