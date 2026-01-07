import React from 'react';
import { WindowCard, RetroButton } from './RetroUI';

const DonationSection = () => {
  const handleDonate = (amount) => {
    // For now, this opens a placeholder - you can replace with actual payment link
    window.open(`https://www.paypal.com/donate?amount=${amount}`, '_blank');
  };

  return (
    <WindowCard title="SUPPORT MYGAMESLIST.EXE" variant="teal">
      <div className="text-center">
        <div className="mb-4">
          <span className="font-pixel text-4xl">☕</span>
        </div>
        <h3 className="font-pixel text-sm text-black mb-2">
          KEEP THE SERVERS RUNNING!
        </h3>
        <p className="font-vt text-lg text-gray-700 mb-4">
          If you enjoy MyGamesList, consider buying us a coffee!
          Your support helps keep this retro dream alive.
        </p>
        
        <div className="flex flex-wrap justify-center gap-2 mb-4">
          <RetroButton 
            onClick={() => handleDonate(3)}
            className="text-sm"
            data-testid="donate-3"
          >
            ☕ $3
          </RetroButton>
          <RetroButton 
            onClick={() => handleDonate(5)}
            variant="primary"
            className="text-sm"
            data-testid="donate-5"
          >
            ☕☕ $5
          </RetroButton>
          <RetroButton 
            onClick={() => handleDonate(10)}
            className="text-sm"
            data-testid="donate-10"
          >
            ☕☕☕ $10
          </RetroButton>
        </div>

        <div className="bg-retro-black text-retro-yellow p-3 font-vt text-sm">
          <p>★ THANK YOU FOR YOUR SUPPORT! ★</p>
          <p>Every donation helps us add new features</p>
        </div>
      </div>
    </WindowCard>
  );
};

export default DonationSection;
