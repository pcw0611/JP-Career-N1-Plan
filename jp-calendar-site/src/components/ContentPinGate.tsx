import { useEffect, useRef, useState } from 'react';

const PIN_EXPECTED = '6997';
const STORAGE_KEY = 'jp_career_auth';
const COOKIE_MAX_AGE = 31536000;

export function isContentAuthed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${STORAGE_KEY}=([^;]+)`));
    if (match && match[1] === PIN_EXPECTED) return true;
    if (localStorage.getItem(STORAGE_KEY) === PIN_EXPECTED) {
      document.cookie = `${STORAGE_KEY}=${PIN_EXPECTED}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
      return true;
    }
  } catch {}
  return false;
}

function saveContentAuth() {
  try {
    document.cookie = `${STORAGE_KEY}=${PIN_EXPECTED}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
    localStorage.setItem(STORAGE_KEY, PIN_EXPECTED);
  } catch {}
}

interface ContentPinGateProps {
  onUnlock: () => void;
  onBackToCalendar: () => void;
}

export default function ContentPinGate({
  onUnlock,
  onBackToCalendar,
}: ContentPinGateProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const attemptUnlock = (candidate: string) => {
    if (candidate.trim() === PIN_EXPECTED) {
      saveContentAuth();
      onUnlock();
      return;
    }
    setError(true);
    setShakeKey((k) => k + 1);
    setPin('');
    inputRef.current?.focus();
  };

  return (
    <div className="pin-gate-overlay" role="dialog" aria-modal="true" aria-labelledby="pin-gate-title">
      <div key={shakeKey} className={`pin-gate-box ${error ? 'pin-shake' : ''}`}>
        <div className="pin-gate-icon" aria-hidden="true">
          🌸
        </div>
        <h2 id="pin-gate-title" className="pin-gate-title">
          日本語キャリア・学習ノート
        </h2>
        <p className="pin-gate-desc">
          JLPT N1・会話・就職面接の専用コンテンツです。
          <br />
          4桁のPINコードを入力してください。
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            attemptUnlock(pin);
          }}
          autoComplete="off"
        >
          <input
            ref={inputRef}
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            className="pin-gate-input"
            placeholder="••••"
            aria-label="4桁のPINコード"
            value={pin}
            onChange={(e) => {
              const val = e.target.value;
              setPin(val);
              if (error) setError(false);
              if (val.length === 4) {
                attemptUnlock(val);
              }
            }}
          />
          <button type="submit" className="pin-gate-btn">
            入室する
          </button>
        </form>

        {error && (
          <p className="pin-gate-error" role="alert">
            PINコードが正しくありません。もう一度お試しください。
          </p>
        )}

        <button
          type="button"
          className="pin-gate-back"
          onClick={onBackToCalendar}
        >
          ← カレンダーに戻る
        </button>
      </div>
    </div>
  );
}
