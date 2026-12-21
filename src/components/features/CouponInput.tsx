'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button, Input } from '@/components/ui';
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

export interface CouponInputProps {
  onApply: (code: string) => void;
  state: 'idle' | 'applying' | 'valid' | 'invalid';
  errorMessage?: string;
}

function CouponInput({ onApply, state, errorMessage }: CouponInputProps) {
  const [code, setCode] = useState('');

  const handleApply = () => {
    if (code.trim()) {
      onApply(code.trim());
    }
  };

  return (
    <div>
      <div className="flex gap-2 items-center">
        <Input
          placeholder="أدخل كود الخصم"
          size="sm"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
          }}
        />
        <Button
          size="sm"
          onClick={handleApply}
          disabled={state === 'applying' || !code.trim()}
        >
          {state === 'applying' ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            'تطبيق'
          )}
        </Button>
      </div>

      {state === 'valid' && (
        <div className="flex items-center gap-1.5 mt-2 text-sm text-success">
          <CheckCircle2 size={14} />
          <span>تم تطبيق الكود</span>
        </div>
      )}
      {state === 'invalid' && (
        <div className="flex items-center gap-1.5 mt-2 text-sm text-error">
          <AlertCircle size={14} />
          <span>{errorMessage || 'كود غير صالح'}</span>
        </div>
      )}
    </div>
  );
}

export { CouponInput };
