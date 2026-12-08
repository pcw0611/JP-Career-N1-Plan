import { useEffect, useMemo, useState } from 'react';
import ContentPinGate, { isContentAuthed } from './components/ContentPinGate';
import SakuraFall from './components/SakuraFall';
import TrackPlaceholder from './components/TrackPlaceholder';
import {
  type DailyStudyRecord,
  type SpecialDateItem,
  formatClockSeconds,
  formatFullDate,
  formatMonthHeading,
  formatStudyMinutes,
  getSeoulTimeInfo,
} from './lib/calendar';

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'] as const;

// シナリオB：2027年12月 JLPT N1 目安（1日1時間ペース・上半期は会話と面接を最優先）
const N1_TARGET_WINDOW = '2027-12-05';

const SPECIAL_DATES: Record<string, SpecialDateItem> = {
  [N1_TARGET_WINDOW]: {
    date: N1_TARGET_WINDOW,
    badge: 'N1目標',
    type: 'target-goal',
    title: 'JLPT N1 目標時期（2027年12月・シナリオB）',
    desc: '1日1時間ペースの1年計画：上半期は会話・面接対策を優先し、2027年12月のN1合格を目指します。',
  },
};

const PILLAR_SLOTS = [
  {
    code: '01',
    title: '会話・敬語',
    badge: '上半期優先',
    detail: '日常・ビジネス日本語',
    sub: '1日1時間枠の軸：自然な相槌、尊敬語・謙譲語、報連相の受け答え練習',
    tab: 'conversation' as const,
  },
  {
    code: '02',
    title: '就職面接',
    badge: '上半期優先',
    detail: '自己紹介・自己PR・志望動機',
    sub: '日本企業の面接頻出質問・ガクチカ・逆質問のスクリプト準備',
    tab: 'interview' as const,
  },
  {
    code: '03',
    title: 'JLPT N1',
    badge: '長期継続',
    detail: '2027年12月目標（約1年）',
    sub: 'N2維持＋N1語彙・漢字を毎日少しずつ積み上げる長期トラック',
    tab: 'n1' as const,
  },
  {
    code: '04',
    title: '学習ログ',
    badge: '記録',
    detail: '記録ベース準備完了',
    sub: '実際の学習時間・練習記録・模擬結果をここに蓄積します',
    jumpToday: true as const,
  },
] as const;

// 実際の学習記録のみ追記します（Anki 日本語デッキ実測・TOEIC分離）
const STUDY_RECORDS: DailyStudyRecord[] = [
  {
    date: '2026-12-07',
    studyMinutes: 71,
    notes: [
      '日本語動画講義 視聴（34分）',
      'Anki「日本語」214回・69枚（36.9分｜Again 152 / Easy 62・18:11〜20:38）',
      '内訳：N2確定43枚(15.5m) / 01基礎9枚(2.2m) / 02数理6枚(14.3m) / 03生活2枚 / 04敬語2枚 / 05N2(3枚) / 06N1(4枚)',
      '語彙マスター構築完了：計8,698枚（7サブデッキ＋N5〜N1グレードバッジ・残New 5,419 / Review 3,279）',
    ],
  },
];

type PageTab = 'calendar' | 'n1' | 'conversation' | 'interview';

function getDaysDiff(targetDate: string, fromDate: string): number {
  return Math.ceil(
    (Date.parse(`${targetDate}T00:00:00+09:00`) -
      Date.parse(`${fromDate}T00:00:00+09:00`)) /
      86400000,
  );
}

function readTabFromLocation(): PageTab {
  if (typeof window === 'undefined') return 'calendar';
  const path = window.location.pathname;
  if (path.includes('/n1')) return 'n1';
  if (path.includes('/conversation')) return 'conversation';
  if (path.includes('/interview')) return 'interview';
  return 'calendar';
}

export default function App() {
  const [seoulTime, setSeoulTime] = useState(() => getSeoulTimeInfo());
  const today = seoulTime.dateKey;
  const [activeTab, setActiveTab] = useState<PageTab>(() => readTabFromLocation());
  const [contentAuthed, setContentAuthed] = useState<boolean>(() => isContentAuthed());
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [visibleMonth, setVisibleMonth] = useState<string>(() => today.slice(0, 7));

  useEffect(() => {
    const syncClock = () => setSeoulTime(getSeoulTimeInfo());
    syncClock();
    const timer = window.setInterval(syncClock, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const activeSky = seoulTime.phase;

  useEffect(() => {
    document.documentElement.dataset.sky = activeSky;
  }, [activeSky]);

  useEffect(() => {
    if (activeTab !== 'calendar' && contentAuthed) {
      document.documentElement.dataset.paper = 'true';
    } else {
      delete document.documentElement.dataset.paper;
    }
  }, [activeTab, contentAuthed]);

  useEffect(() => {
    const onPopState = () => setActiveTab(readTabFromLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTab = (tab: PageTab) => {
    setActiveTab(tab);
    const nextPath =
      tab === 'n1'
        ? '/n1'
        : tab === 'conversation'
          ? '/conversation'
          : tab === 'interview'
            ? '/interview'
            : '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const daysToN1Window = useMemo(
    () => Math.max(0, getDaysDiff(N1_TARGET_WINDOW, today)),
    [today],
  );

  const [year, monthNumber] = visibleMonth.split('-').map(Number);

  const moveMonth = (offset: number) => {
    const next = new Date(Date.UTC(year, monthNumber - 1 + offset, 1));
    setVisibleMonth(
      `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}`,
    );
  };

  const jumpToDate = (dateKey: string) => {
    setSelectedDate(dateKey);
    setVisibleMonth(dateKey.slice(0, 7));
    if (activeTab !== 'calendar') {
      navigateTab('calendar');
    }
  };

  const cells = useMemo(() => {
    const firstWeekday = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    return [
      ...Array<null>(firstWeekday).fill(null),
      ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];
  }, [year, monthNumber]);

  const recordedDates = useMemo(
    () => new Set(STUDY_RECORDS.map((r) => r.date)),
    [],
  );

  const totalStudyMinutes = useMemo(
    () => STUDY_RECORDS.reduce((sum, r) => sum + r.studyMinutes, 0),
    [],
  );

  const selectedRecord = useMemo(
    () => STUDY_RECORDS.find((r) => r.date === selectedDate),
    [selectedDate],
  );

  const selectedSpecial = SPECIAL_DATES[selectedDate];
  const latestDate = STUDY_RECORDS.at(-1)?.date;

  return (
    <>
      {activeTab === 'calendar' && <SakuraFall sky={activeSky} />}

      <main className="site-shell">
        <header className="topbar">
          <div className="brand-group">
            <p className="eyebrow">日本語キャリア計画</p>
            <h1 className="brand-title">
              <span>学習カレンダー</span>
              <span className="season-pill">🌸 春・桜</span>
            </h1>
          </div>

          <div className="topbar-actions">
            <div className="sky-badge" title={`日本時間・韓国時間 (${seoulTime.clockLabel})`}>
              <span className="sky-dot" aria-hidden="true" />
              <span>{seoulTime.clockLabel}</span>
            </div>

            <button
              type="button"
              className="exam-chip chip-exam"
              onClick={() => jumpToDate(N1_TARGET_WINDOW)}
              title="JLPT N1目標時期へ移動"
            >
              <span className="chip-dot" aria-hidden="true" />
              <span>N1目標</span>
              <strong className="chip-dday">D-{daysToN1Window}</strong>
            </button>

            <div className="exam-chip chip-target" title="学習3本柱">
              <span className="chip-dot" aria-hidden="true" />
              <span>分野</span>
              <strong className="chip-dday">N1・会話・面接</strong>
            </div>
          </div>
        </header>

        <nav className="calendar-section-nav" aria-label="学習セクション">
          <a
            href="/"
            aria-current={activeTab === 'calendar' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              navigateTab('calendar');
            }}
          >
            カレンダー
          </a>
          <a
            href="/n1"
            aria-current={activeTab === 'n1' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              navigateTab('n1');
            }}
          >
            JLPT N1
          </a>
          <a
            href="/conversation"
            aria-current={activeTab === 'conversation' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              navigateTab('conversation');
            }}
          >
            会話・敬語
          </a>
          <a
            href="/interview"
            aria-current={activeTab === 'interview' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              navigateTab('interview');
            }}
          >
            就職面接
          </a>
        </nav>

        {activeTab !== 'calendar' && !contentAuthed && (
          <ContentPinGate
            onUnlock={() => setContentAuthed(true)}
            onBackToCalendar={() => navigateTab('calendar')}
          />
        )}

        {activeTab === 'n1' && contentAuthed && (
          <TrackPlaceholder
            eyebrow="TRACK 01 · JLPT N1"
            title="JLPT N1 合格対策"
            subtitle="N2の土台を維持しながら、N1レベルの語彙・漢字・文法・長文読解・聴解へ段階的に広げていくエリアです。"
            modules={[
              {
                code: 'N1-01',
                title: 'N1 語彙・漢字（Anki連携）',
                desc: 'N2の復習を維持しつつ、N1の抽象語・文章語・慣用表現を追加予定',
                status: '準備中',
              },
              {
                code: 'N1-02',
                title: 'N1 文法・類義表現の整理',
                desc: '紛らわしい文型のニュアンス差と実戦四択トレーニング',
                status: '予定',
              },
              {
                code: 'N1-03',
                title: '評論・実務長文の精読練習',
                desc: '筆者の主張・要旨把握・情報検索のスピード強化',
                status: '予定',
              },
              {
                code: 'N1-04',
                title: '聴解・即時応答 / 統合理解',
                desc: '会議・ニュース速度での聞き取りとシャドーイング',
                status: '予定',
              },
            ]}
            onBackToCalendar={() => navigateTab('calendar')}
          />
        )}

        {activeTab === 'conversation' && contentAuthed && (
          <TrackPlaceholder
            eyebrow="TRACK 02 · CONVERSATION"
            title="日常会話・ビジネス敬語"
            subtitle="日本の職場や日常生活で自然に受け答えできるよう、定型表現・敬語・応答練習をまとめるエリアです。"
            modules={[
              {
                code: 'SPK-01',
                title: 'ビジネス敬語・クッション言葉',
                desc: '報連相（報告・連絡・相談）、依頼、丁寧な断り方のフレーズ整理',
                status: '準備中',
              },
              {
                code: 'SPK-02',
                title: '自然な会話・相槌・会議表現',
                desc: '雑談から意見提示・確認質問までスムーズに繋ぐ言い回し',
                status: '予定',
              },
              {
                code: 'SPK-03',
                title: '音声シャドーイング・即答練習',
                desc: '質問を聞いて日本語で瞬時に返す反復トレーニング',
                status: '予定',
              },
            ]}
            onBackToCalendar={() => navigateTab('calendar')}
          />
        )}

        {activeTab === 'interview' && contentAuthed && (
          <TrackPlaceholder
            eyebrow="TRACK 03 · JOB INTERVIEW"
            title="日本就職 面接・ES対策"
            subtitle="日本企業の一次面接から最終面接まで頻出の質問対策・回答スクリプト・逆質問をまとめるエリアです。"
            modules={[
              {
                code: 'INT-01',
                title: '基本3軸：自己紹介・自己PR・志望動機',
                desc: '1分自己紹介、強みと根拠エピソード、企業・職種への志望理由の構成',
                status: '準備中',
              },
              {
                code: 'INT-02',
                title: '職務・経験の深掘り質問対策',
                desc: '成果・課題解決・チーム協働・日本で働く理由への論理的な回答準備',
                status: '予定',
              },
              {
                code: 'INT-03',
                title: '逆質問・入退室・面接マナー',
                desc: '意欲が伝わる逆質問リストと本番形式の模擬練習',
                status: '予定',
              },
            ]}
            onBackToCalendar={() => navigateTab('calendar')}
          />
        )}

        {activeTab === 'calendar' && (
          <>
            <section className="study-goal" aria-labelledby="study-goal-title">
              <div className="study-goal-heading">
                <div>
                  <p className="eyebrow" id="study-goal-title">
                    累計学習時間
                  </p>
                  <p className="study-goal-period">
                    シナリオB：会話・面接優先 ＋ 2027年12月 JLPT N1
                    <span>
                      1日最大1時間ペースで無理なく積み上げる継続ワークスペース
                    </span>
                  </p>
                </div>
                <span className="study-goal-countdown">
                  桜ベース
                </span>
              </div>

              <div className="study-goal-numbers" aria-label="累計学習時間">
                <strong>{formatStudyMinutes(totalStudyMinutes)}</strong>
                <span className="study-goal-divider">/</span>
                <span>長期継続トラック</span>
              </div>

              <div className="study-goal-meter-row">
                <div
                  className="study-goal-track"
                  role="progressbar"
                  aria-label="学習進捗"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={0}
                >
                  <div className="study-goal-fill" style={{ width: '0%' }} />
                </div>
                <strong>0.0%</strong>
              </div>

              <div className="study-goal-footer">
                <p>方針：N2維持＆軽い会話 → 上半期は会話・面接優先 → 2027年12月N1目標</p>
                <p>
                  最新記録：<strong>{latestDate ?? 'まだありません'}</strong>
                </p>
              </div>
            </section>

            <section
              id="missions"
              className="daily-missions"
              aria-labelledby="daily-missions-title"
            >
              <div className="mission-header">
                <div>
                  <p className="eyebrow accent">学習トラック · {today}</p>
                  <h2 id="daily-missions-title">
                    日本語学習ハブ <span>N1・会話・面接</span>
                  </h2>
                </div>
                <span className="mission-badge-base">ベース準備完了</span>
              </div>

              <div className="mission-grid">
                {PILLAR_SLOTS.map((slot) => (
                  <article key={slot.code} className="mission-item">
                    <div className="mission-item-title">
                      <span className="mission-icon" aria-hidden="true">
                        {slot.code}
                      </span>
                      <h3>{slot.title}</h3>
                      <span className="mission-state">{slot.badge}</span>
                    </div>
                    <strong className="mission-detail">{slot.detail}</strong>
                    <p>{slot.sub}</p>
                    {'tab' in slot && slot.tab && (
                      <button
                        type="button"
                        className="mission-action-link"
                        onClick={() => navigateTab(slot.tab)}
                      >
                        開く →
                      </button>
                    )}
                    {'jumpToday' in slot && slot.jumpToday && (
                      <button
                        type="button"
                        className="mission-action-link"
                        onClick={() => jumpToDate(today)}
                      >
                        今日を見る →
                      </button>
                    )}
                  </article>
                ))}
              </div>
            </section>

            <div className="main-grid">
              <section className="calendar-card card" aria-label="学習カレンダー">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">カレンダー</p>
                    <h3>{formatMonthHeading(visibleMonth)}</h3>
                  </div>

                  <div className="calendar-tools">
                    <div className="legend" aria-label="凡例">
                      <span className="legend-item">
                        <i className="legend-dot dot-record" aria-hidden="true" />
                        記録あり
                      </span>
                      <span className="legend-item">
                        <i className="legend-dot dot-exam" aria-hidden="true" />
                        目標時期
                      </span>
                    </div>

                    <div className="calendar-nav">
                      <button type="button" onClick={() => moveMonth(-1)}>
                        &lsaquo; 前月
                      </button>
                      <button
                        type="button"
                        onClick={() => jumpToDate(today)}
                      >
                        今日
                      </button>
                      <button type="button" onClick={() => moveMonth(1)}>
                        翌月 &rsaquo;
                      </button>
                    </div>
                  </div>
                </div>

                <div className="weekdays" aria-hidden="true">
                  {WEEKDAYS.map((day) => (
                    <span key={day}>{day}</span>
                  ))}
                </div>

                <div className="calendar-grid">
                  {cells.map((day, idx) => {
                    if (day === null) {
                      return <span key={`empty-${idx}`} className="empty-cell" />;
                    }
                    const dateKey = `${visibleMonth}-${String(day).padStart(2, '0')}`;
                    const hasRecord = recordedDates.has(dateKey);
                    const special = SPECIAL_DATES[dateKey];
                    const isToday = dateKey === today;
                    const isSelected = dateKey === selectedDate;
                    return (
                      <button
                        key={dateKey}
                        type="button"
                        className={[
                          isSelected ? 'selected' : '',
                          isToday ? 'today' : '',
                          hasRecord ? 'recorded' : '',
                          special ? `special-day ${special.type}` : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        aria-label={`${dateKey}${special ? ` - ${special.title}` : ''}`}
                        aria-pressed={isSelected}
                        onClick={() => setSelectedDate(dateKey)}
                      >
                        {special && (
                          <span className={`cell-tag ${special.type}`}>
                            {special.badge}
                          </span>
                        )}
                        <span className="cell-day-num">{day}</span>
                        {hasRecord && <i aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>

                <div className="exam-milestones">
                  <div className="milestones-header">
                    <p className="eyebrow">ロードマップ</p>
                    <h4>長期目標・マイルストーン</h4>
                  </div>
                  <div className="milestones-grid">
                    {Object.values(SPECIAL_DATES)
                      .sort((a, b) => a.date.localeCompare(b.date))
                      .map((info) => {
                        const diff = Math.max(0, getDaysDiff(info.date, today));
                        const weekday = new Intl.DateTimeFormat('ja-JP', {
                          timeZone: 'Asia/Seoul',
                          weekday: 'short',
                        }).format(new Date(`${info.date}T12:00:00+09:00`));
                        return (
                          <button
                            key={info.date}
                            type="button"
                            className={`milestone-item is-target ${selectedDate === info.date ? 'active' : ''}`}
                            onClick={() => jumpToDate(info.date)}
                          >
                            <div className="ms-badge target">
                              D-{diff}
                            </div>
                            <div className="ms-date">
                              {Number(info.date.slice(5, 7))}/
                              {Number(info.date.slice(8, 10))} ({weekday})
                            </div>
                            <div className="ms-info">
                              <strong>{info.title}</strong>
                              <p>{info.desc}</p>
                            </div>
                          </button>
                        );
                      })}
                  </div>
                </div>
              </section>

              <aside className="day-card card" aria-label="選択中の日の記録">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">選択中の日</p>
                    <h3>{formatFullDate(selectedDate)}</h3>
                  </div>
                  <div className="day-header-badges">
                    {selectedSpecial && (
                      <span className={`special-day-badge ${selectedSpecial.type}`}>
                        {selectedSpecial.badge}
                      </span>
                    )}
                    {selectedDate === today && (
                      <span className="today-badge">今日</span>
                    )}
                  </div>
                </div>

                {selectedSpecial && (
                  <div className={`special-callout ${selectedSpecial.type}`}>
                    <div className="callout-header">
                      <span className="callout-icon" aria-hidden="true">
                        🌸
                      </span>
                      <div>
                        <strong>{selectedSpecial.title}</strong>
                        <p>{selectedSpecial.desc}</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="metric-grid">
                  <div>
                    <span>学習時間</span>
                    <strong>
                      {selectedRecord
                        ? formatStudyMinutes(selectedRecord.studyMinutes)
                        : '0時間 00分'}
                    </strong>
                    <small>
                      {selectedRecord ? '記録合計' : '未記録'}
                    </small>
                  </div>
                  <div>
                    <span>練習問題</span>
                    <strong>
                      {selectedRecord?.tests
                        ? `${selectedRecord.tests.correct} / ${selectedRecord.tests.total}`
                        : '0 / 0'}
                    </strong>
                    <small>
                      {selectedRecord?.tests?.total
                        ? `正答率 ${Math.round((selectedRecord.tests.correct / selectedRecord.tests.total) * 100)}%`
                        : 'まだありません'}
                    </small>
                  </div>
                  <div>
                    <span>会話・面接</span>
                    <strong>
                      {selectedRecord?.tests
                        ? formatClockSeconds(selectedRecord.tests.elapsedSeconds)
                        : '0:00'}
                    </strong>
                    <small>発話・練習時間</small>
                  </div>
                  <div>
                    <span>復習メモ</span>
                    <strong>— / — / —</strong>
                    <small>誤答・不安・未回答</small>
                  </div>
                </div>

                {selectedRecord?.notes && selectedRecord.notes.length > 0 && (
                  <div className="day-notes-box" aria-label="学習ログ">
                    <span className="day-notes-label">学習メモ</span>
                    <ul>
                      {selectedRecord.notes.map((note, idx) => (
                        <li key={idx}>{note}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {!selectedRecord && (
                  <div className="empty-state" role="status">
                    <span aria-hidden="true">🌸</span>
                    <strong>この日の記録はまだありません</strong>
                    <p>
                      N1学習・会話練習・面接準備の記録を追加するとここに表示されます。
                    </p>
                  </div>
                )}
              </aside>
            </div>
          </>
        )}

        <footer>
          日本語キャリア・N1 学習カレンダー · 春（桜）版
        </footer>
      </main>
    </>
  );
}
