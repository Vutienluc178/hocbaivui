import React, { useState, useEffect, useRef } from 'react';
import { GraduationCap, User, Users, BookMarked, Key, PlayCircle, Info, ShieldCheck, Moon, Sun, Trash2, Music, Music2 } from 'lucide-react';
import { StudyScreen } from './components/StudyScreen';
import { SummaryScreen } from './components/SummaryScreen';
import { TeacherAuthModal, TeacherModal, SaveCodeModal, AlertModal, GuideModal, ExitModal, PreStudyModal, ReviewModal } from './components/Modals';
import { Card, Stats, SavedCode, StudyMode, Screen, Rating } from './types';
import { cn } from './lib/utils';
import { Eye, BookOpen } from 'lucide-react';

const MOTIVATIONAL_QUOTES = [
  "Đừng dừng lại khi mệt mỏi, hãy dừng lại khi đã xong!",
  "Kẻ thù lớn nhất của sự thành công là sự bỏ cuộc. Cố thêm một chút nữa nhé!",
  "Mỗi công thức bạn nhớ hôm nay sẽ là viên gạch xây tương lai ngày mai.",
  "Học tập là hạt giống của kiến thức, kiến thức là hạt giống của hạnh phúc.",
  "Trái ngọt luôn dành cho những người kiên trì đến phút cuối."
];

export default function App() {
  // UI State
  const [screen, setScreen] = useState<Screen>('setup');
  const [theme, setTheme] = useState<'light' | 'dark' | 'paper'>(() => {
    const saved = localStorage.getItem('mathflash_theme');
    if (saved === 'light' || saved === 'dark' || saved === 'paper') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark', 'paper');
    root.classList.add(theme);
    localStorage.setItem('mathflash_theme', theme);
  }, [theme]);

  // Form State
  const [studentName, setStudentName] = useState('');
  const [className, setClassName] = useState('');
  const [lessonName, setLessonName] = useState('');
  const [studyCode, setStudyCode] = useState('');
  const [mode, setMode] = useState<StudyMode>('spaced');
  const [savedCodes, setSavedCodes] = useState<SavedCode[]>(() => {
    try {
      const saved = localStorage.getItem('mathflash_saved_codes');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Study State
  const [cards, setCards] = useState<Card[]>([]);
  const [queue, setQueue] = useState<number[]>([]);
  const [stats, setStats] = useState<Stats>({ easy: 0, medium: 0, hard: 0, totalReviewed: 0 });
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [scriptUrl, setScriptUrl] = useState('');

  // Modals State
  const [isTeacherAuthOpen, setIsTeacherAuthOpen] = useState(false);
  const [isTeacherOpen, setIsTeacherOpen] = useState(false);
  const [isSaveCodeOpen, setIsSaveCodeOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isExitOpen, setIsExitOpen] = useState(false);
  const [isPreStudyOpen, setIsPreStudyOpen] = useState(false);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [teacherAuthError, setTeacherAuthError] = useState(false);
  const [exitQuote, setExitQuote] = useState('');
  const [attemptCount, setAttemptCount] = useState(0);

  // Music State
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const tracks = [
      'https://files.catbox.moe/s6v8ic.mp3',
      'https://files.catbox.moe/r8lygd.mp3'
    ];
    const randomTrack = tracks[Math.floor(Math.random() * tracks.length)];
    const audio = new Audio(randomTrack);
    audio.loop = true;
    audioRef.current = audio;

    // Try to autoplay
    const playAttempt = () => {
      audio.play().then(() => {
        setIsMusicPlaying(true);
        window.removeEventListener('click', playAttempt);
      }).catch(() => {
        // Autoplay blocked, wait for user interaction
      });
    };

    window.addEventListener('click', playAttempt);

    return () => {
      audio.pause();
      window.removeEventListener('click', playAttempt);
    };
  }, []);

  const toggleMusic = () => {
    if (audioRef.current) {
      if (isMusicPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsMusicPlaying(!isMusicPlaying);
    }
  };

  const toggleTheme = () => {
    setTheme(prev => {
      if (prev === 'light') return 'paper';
      if (prev === 'paper') return 'dark';
      return 'light';
    });
  };

  useEffect(() => {
    let interval: number;
    if (screen === 'study') {
      interval = window.setInterval(() => {
        setSecondsElapsed(s => s + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [screen]);

  const showAlert = (msg: string) => setAlertMessage(msg);

  const parseCSV = (csvText: string) => {
    const lines = csvText.split('\n');
    const parsed: Card[] = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const parts = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
      if (parts.length >= 2) {
        const front = parts[0].replace(/^"|"$/g, '').trim();
        const back = parts[1].replace(/^"|"$/g, '').trim();
        if (front && back && front.toLowerCase() !== "câu hỏi") {
          parsed.push({ id: i, front, back });
        }
      }
    }
    return parsed;
  };

  const startStudy = async () => {
    let actualSourceId = studyCode;
    let currentScriptUrl = '';

    try {
      if (studyCode.length > 20 && !studyCode.includes(' ')) {
        const decoded = JSON.parse(decodeURIComponent(escape(atob(studyCode))));
        if (decoded.s) {
          actualSourceId = decoded.s;
          currentScriptUrl = decoded.u || '';
          if (decoded.l && !lessonName) setLessonName(decoded.l);
        }
      }
    } catch {}

    if (!studentName || !className || !lessonName || !actualSourceId) {
      showAlert("Vui lòng nhập đầy đủ thông tin!");
      return;
    }

    setScreen('loading');
    setScriptUrl(currentScriptUrl);

    // Load attempt count for this lesson
    const savedAttempts = localStorage.getItem(`mathflash_attempts_${lessonName}`);
    setAttemptCount(savedAttempts ? parseInt(savedAttempts) : 0);

    if (actualSourceId.toLowerCase() === 'demo') {
      const demoCards = [
        { id: 1, front: "Phương trình đường tròn tâm $I(a;b)$, bán kính $R$?", back: "$(x-a)^2 + (y-b)^2 = R^2$" },
        { id: 2, front: "Đạo hàm của $x^n$ là gì?", back: "$n \\cdot x^{n-1}$" },
        { id: 3, front: "Nghiệm phương trình bậc 2 ($ax^2 + bx + c = 0$)", back: "$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$" }
      ];
      setCards(demoCards);
      setQueue(demoCards.map((_, i) => i).sort(() => Math.random() - 0.5));
      setScreen('setup'); // Keep setup screen but show modal
      setIsPreStudyOpen(true);
    } else {
      try {
        const url = `https://docs.google.com/spreadsheets/d/${actualSourceId}/export?format=csv`;
        const res = await fetch(url);
        if (!res.ok) throw new Error("Không thể tải dữ liệu.");
        const text = await res.text();
        const parsed = parseCSV(text);
        if (parsed.length === 0) throw new Error("Dữ liệu trống.");
        setCards(parsed);
        setQueue(parsed.map((_, i) => i).sort(() => Math.random() - 0.5));
        setScreen('setup'); // Keep setup screen but show modal
        setIsPreStudyOpen(true);
      } catch (e: any) {
        showAlert(e.message);
        setScreen('setup');
      }
    }
  };

  const handleRating = (rating: Rating) => {
    setStats(prev => ({
      ...prev,
      [rating]: prev[rating] + 1,
      totalReviewed: prev.totalReviewed + 1
    }));

    const newQueue = [...queue];
    const finishedIndex = newQueue.shift()!;

    if (mode === 'spaced') {
      if (rating === 'hard') {
        const pos = Math.min(newQueue.length, Math.floor(Math.random() * 2) + 1);
        newQueue.splice(pos, 0, finishedIndex);
      } else if (rating === 'medium') {
        const pos = Math.min(newQueue.length, Math.floor(Math.random() * 3) + 3);
        newQueue.splice(pos, 0, finishedIndex);
      }
    }

    if (newQueue.length === 0) {
      finishStudy();
    } else {
      setQueue(newQueue);
    }
  };

  const finishStudy = () => {
    const newAttemptCount = attemptCount + 1;
    setAttemptCount(newAttemptCount);
    localStorage.setItem(`mathflash_attempts_${lessonName}`, String(newAttemptCount));

    setScreen('summary');
    if (scriptUrl) {
      const params = new URLSearchParams({
        student: studentName,
        class: className,
        lesson: lessonName,
        time: `${Math.floor(secondsElapsed / 60)}:${secondsElapsed % 60}`,
        total: String(stats.totalReviewed),
        easy: String(stats.easy),
        medium: String(stats.medium),
        hard: String(stats.hard)
      });
      fetch(`${scriptUrl}?${params}`, { mode: 'no-cors' });
    }
  };

  const handleVerifyTeacher = (pwd: string) => {
    const normalized = pwd.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase();
    const teacherPassword = import.meta.env.VITE_TEACHER_PASSWORD || 'thayluc';
    if (normalized === teacherPassword.toLowerCase()) {
      setIsTeacherAuthOpen(false);
      setIsTeacherOpen(true);
      setTeacherAuthError(false);
    } else {
      setTeacherAuthError(true);
    }
  };

  const handleGenerateKey = (s: string, l: string, u: string) => {
    if (!s) {
      showAlert("Vui lòng nhập ID Sheet!");
      return '';
    }
    const config = { s, l, u };
    return btoa(unescape(encodeURIComponent(JSON.stringify(config))));
  };

  const handleSaveCode = (name: string) => {
    const newSaved = [...savedCodes, { code: studyCode, name }];
    setSavedCodes(newSaved);
    localStorage.setItem('mathflash_saved_codes', JSON.stringify(newSaved));
    setIsSaveCodeOpen(false);
  };

  const deleteSavedCode = (idx: number) => {
    const newSaved = savedCodes.filter((_, i) => i !== idx);
    setSavedCodes(newSaved);
    localStorage.setItem('mathflash_saved_codes', JSON.stringify(newSaved));
  };

  return (
    <div className={cn("h-[100dvh] w-screen transition-colors duration-700 flex flex-col overflow-hidden relative", theme === 'paper' ? 'paper' : theme === 'dark' ? 'bg-slate-900 text-slate-100' : 'bg-slate-50 text-slate-800')}>
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-50 flex gap-3">
        <button 
          onClick={toggleMusic} 
          className={cn(
            "p-3 rounded-full shadow-lg border transition-all hover:scale-110 active:scale-95",
            isMusicPlaying 
              ? "bg-blue-600 border-blue-500 text-white animate-pulse" 
              : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400"
          )}
          title={isMusicPlaying ? "Tắt nhạc" : "Bật nhạc"}
        >
          {isMusicPlaying ? <Music2 className="w-5 h-5" /> : <Music className="w-5 h-5" />}
        </button>
        <button 
          onClick={toggleTheme} 
          className="p-3 bg-white dark:bg-slate-800 rounded-full shadow-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center transition-all hover:scale-110 active:scale-95"
          title="Đổi giao diện"
        >
          {theme === 'light' && <Sun className="w-5 h-5 text-amber-400" />}
          {theme === 'paper' && <BookOpen className="w-5 h-5 text-amber-700" />}
          {theme === 'dark' && <Moon className="w-5 h-5 text-blue-400" />}
        </button>
      </div>

      {screen === 'setup' && (
        <div className="flex-1 flex items-center justify-center p-4 overflow-y-auto">
          <div className="max-w-md w-full bg-white dark:bg-slate-800 rounded-2xl shadow-xl overflow-hidden border border-slate-100 dark:border-slate-700">
            <div className="bg-blue-600 p-6 text-white text-center">
              <GraduationCap className="w-16 h-16 mx-auto mb-2 opacity-90" />
              <h1 className="text-3xl font-bold mb-1">MathFlash</h1>
              <p className="text-blue-100 text-sm">Học công thức Toán học qua thẻ ghi nhớ</p>
            </div>
            
            <div className="p-8 space-y-5">
              <div className="space-y-4">
                <div className="relative">
                  <User className="absolute left-3 top-3.5 text-slate-400 w-5 h-5" />
                  <input type="text" value={studentName} onChange={e => setStudentName(e.target.value)} className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 outline-none focus:ring-2 focus:ring-blue-500" placeholder="Tên học sinh" />
                </div>
                <div className="relative">
                  <Users className="absolute left-3 top-3.5 text-slate-400 w-5 h-5" />
                  <input type="text" value={className} onChange={e => setClassName(e.target.value)} className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 outline-none focus:ring-2 focus:ring-blue-500" placeholder="Lớp học" />
                </div>
                <div className="relative">
                  <BookMarked className="absolute left-3 top-3.5 text-slate-400 w-5 h-5" />
                  <input type="text" value={lessonName} onChange={e => setLessonName(e.target.value)} className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 outline-none focus:ring-2 focus:ring-blue-500" placeholder="Tên bài học" />
                </div>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Key className="absolute left-3 top-3.5 text-slate-400 w-5 h-5" />
                    <input type="text" value={studyCode} onChange={e => setStudyCode(e.target.value)} className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 outline-none focus:ring-2 focus:ring-blue-500" placeholder="Mã học" />
                  </div>
                  <button onClick={() => setIsSaveCodeOpen(true)} className="px-4 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 rounded-lg border border-emerald-200"><ShieldCheck className="w-6 h-6" /></button>
                </div>

                {savedCodes.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {savedCodes.map((c, i) => (
                      <div key={i} className="flex items-center bg-slate-100 dark:bg-slate-700 rounded-full px-3 py-1 text-xs border border-slate-200">
                        <button onClick={() => setStudyCode(c.code)} className="font-medium truncate max-w-[100px]">{c.name}</button>
                        <button onClick={() => deleteSavedCode(i)} className="ml-1 text-slate-400 hover:text-red-500"><Trash2 className="w-3 h-3" /></button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => setMode('normal')} className={cn("py-3 rounded-lg border-2 font-medium transition-all", mode === 'normal' ? "border-blue-500 bg-blue-50 text-blue-700" : "border-slate-200")}>Cơ bản</button>
                  <button onClick={() => setMode('spaced')} className={cn("py-3 rounded-lg border-2 font-medium transition-all", mode === 'spaced' ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-slate-200")}>Nhớ lâu</button>
                </div>
              </div>

              <button onClick={startStudy} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl shadow-lg flex items-center justify-center gap-2 text-lg transition-all active:scale-95">
                <PlayCircle className="w-6 h-6" /> Bắt đầu học
              </button>

              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setIsReviewOpen(true)} className="bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-600 dark:text-slate-200 font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95">
                  <Eye className="w-5 h-5" /> Xem thẻ
                </button>
                <button onClick={() => setIsGuideOpen(true)} className="bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-600 dark:text-slate-200 font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95">
                  <Info className="w-5 h-5" /> Hướng dẫn
                </button>
              </div>

              <div className="pt-5 border-t border-slate-100 dark:border-slate-700 text-center">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Tác giả: Thầy Vũ Tiến Lực</p>
                <button onClick={() => setIsTeacherAuthOpen(true)} className="mt-2 text-xs font-bold text-slate-400 hover:text-blue-600 flex items-center justify-center gap-1.5 mx-auto">
                  <ShieldCheck className="w-4 h-4" /> Dành cho Giáo viên
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {screen === 'loading' && (
        <div className="flex-1 flex flex-col items-center justify-center">
          <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
          <p className="text-slate-600 font-medium">Đang tải dữ liệu bài học...</p>
        </div>
      )}

      {screen === 'study' && (
        <StudyScreen
          studentName={studentName}
          className={className}
          lessonName={lessonName}
          cards={cards}
          queue={queue}
          onRating={handleRating}
          onExit={() => { setExitQuote(MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)]); setIsExitOpen(true); }}
          secondsElapsed={secondsElapsed}
          totalReviewed={stats.totalReviewed}
          theme={theme}
        />
      )}

      {screen === 'summary' && (
        <SummaryScreen
          studentName={studentName}
          lessonName={lessonName}
          secondsElapsed={secondsElapsed}
          stats={stats}
          totalCards={cards.length}
          attemptCount={attemptCount}
          theme={theme}
          onHome={() => { setScreen('setup'); setSecondsElapsed(0); setStats({ easy: 0, medium: 0, hard: 0, totalReviewed: 0 }); }}
        />
      )}

      <TeacherAuthModal isOpen={isTeacherAuthOpen} onClose={() => setIsTeacherAuthOpen(false)} onVerify={handleVerifyTeacher} error={teacherAuthError} theme={theme} />
      <TeacherModal isOpen={isTeacherOpen} onClose={() => setIsTeacherOpen(false)} onGenerate={handleGenerateKey} theme={theme} />
      <SaveCodeModal isOpen={isSaveCodeOpen} onClose={() => setIsSaveCodeOpen(false)} code={studyCode} onSave={handleSaveCode} theme={theme} />
      <AlertModal isOpen={!!alertMessage} onClose={() => setAlertMessage('')} message={alertMessage} theme={theme} />
      <GuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} theme={theme} />
      <ExitModal isOpen={isExitOpen} onClose={() => setIsExitOpen(false)} onConfirm={() => { setIsExitOpen(false); finishStudy(); }} quote={exitQuote} theme={theme} />
      <PreStudyModal isOpen={isPreStudyOpen} onConfirm={() => { setIsPreStudyOpen(false); setScreen('study'); }} theme={theme} />
      <ReviewModal isOpen={isReviewOpen} onClose={() => setIsReviewOpen(false)} cards={cards} lessonName={lessonName} theme={theme} />
    </div>
  );
}
