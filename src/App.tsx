/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Brain,
  Lightbulb,
  AlertCircle,
  ArrowRight,
  Shuffle,
  Plus,
  Volume2,
  CheckCircle,
  XCircle,
  RotateCcw,
  Sparkles,
  Trash2,
  PlusCircle,
  GraduationCap,
  BookOpen,
  Check,
  Info,
  Layers,
  Award
} from 'lucide-react';
import { VocabCard } from './types';
import { DEFAULT_VOCABULARY, ALL_CATEGORIES, PARTS_OF_SPEECH } from './vocabData';

export default function App() {
  // --- STATE ---
  const [cards, setCards] = useState<VocabCard[]>(() => {
    const saved = localStorage.getItem('vocab_flashcards_list');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch (e) {
        console.error('Failed to parse saved vocabulary', e);
      }
    }
    return DEFAULT_VOCABULARY;
  });

  const [selectedCategory, setSelectedCategory] = useState<string>('ทั้งหมด');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unlearned' | 'practicing' | 'learned'>('all');
  const [currentId, setCurrentId] = useState<string>('');
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [showNotification, setShowNotification] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  // Form states
  const [newWord, setNewWord] = useState('');
  const [newTranslation, setNewTranslation] = useState('');
  const [newPartOfSpeech, setNewPartOfSpeech] = useState('Noun');
  const [customCategory, setCustomCategory] = useState('');
  const [newCategorySelection, setNewCategorySelection] = useState('หมวดหมู่ของฉัน');
  const [newExample, setNewExample] = useState('');
  const [newExampleTranslation, setNewExampleTranslation] = useState('');

  // Persist cards
  useEffect(() => {
    localStorage.setItem('vocab_flashcards_list', JSON.stringify(cards));
  }, [cards]);

  // Display notification helper
  const triggerNotification = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setShowNotification({ message, type });
    setTimeout(() => {
      setShowNotification(null);
    }, 4000);
  };

  // Speaks the given word using Web Speech API
  const handleSpeak = (text: string, e?: React.MouseEvent) => {
    if (e) {
      // Prevent triggering the card flip when clicking the speaker icon
      e.stopPropagation();
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.85; // Slightly slower English speech
      window.speechSynthesis.speak(utterance);
    } else {
      triggerNotification('ระบบไม่รองรับการออกเสียงบนเบราว์เซอร์นี้', 'error');
    }
  };

  // Filter cards based on tag choice & status selection
  const filteredCards = useMemo(() => {
    return cards.filter((card) => {
      const matchCategory =
        selectedCategory === 'ทั้งหมด' || card.category === selectedCategory;
      const matchStatus =
        statusFilter === 'all' || card.learnedStatus === statusFilter;
      return matchCategory && matchStatus;
    });
  }, [cards, selectedCategory, statusFilter]);

  // Handle active card determination
  const activeCard = useMemo(() => {
    if (filteredCards.length === 0) return null;
    const found = filteredCards.find((c) => c.id === currentId);
    if (found) return found;
    // Fallback to first card if previous selected card doesn't exist in filtered list
    return filteredCards[0];
  }, [filteredCards, currentId]);

  // Side-effect to set first card if index doesn't suit
  useEffect(() => {
    if (filteredCards.length > 0 && !filteredCards.some((c) => c.id === currentId)) {
      setCurrentId(filteredCards[0].id);
      setIsFlipped(false);
    }
  }, [filteredCards, currentId]);

  // --- STATS SYSTEM ---
  const stats = useMemo(() => {
    const total = cards.length;
    const learned = cards.filter((c) => c.learnedStatus === 'learned').length;
    const practicing = cards.filter((c) => c.learnedStatus === 'practicing').length;
    const unlearned = cards.filter((c) => c.learnedStatus === 'unlearned').length;
    
    // Calculate accuracy percentage based on user ratings
    const totalCorrect = cards.reduce((sum, c) => sum + c.rememberedCount, 0);
    const totalIncorrect = cards.reduce((sum, c) => sum + c.forgottenCount, 0);
    const accuracy = totalCorrect + totalIncorrect > 0 
      ? Math.round((totalCorrect / (totalCorrect + totalIncorrect)) * 100) 
      : 0;

    return {
      total,
      learned,
      practicing,
      unlearned,
      totalCorrect,
      totalIncorrect,
      accuracy
    };
  }, [cards]);

  // --- ACTIONS ---
  
  // Randomize to a different card in the active pool
  const handleNextRandom = () => {
    if (filteredCards.length <= 1) {
      triggerNotification('มีคำศัพท์เพียงพอแค่การ์ดเดียวในหมวดหมู่นี้', 'info');
      setIsFlipped(false);
      return;
    }
    
    setIsFlipped(false);
    
    // Wait for fade-flip transition before changing content to make it smooth
    setTimeout(() => {
      const currentIndex = filteredCards.findIndex((c) => c.id === currentId);
      let nextIndex = currentIndex;
      
      // Ensure we draw a different card if possible
      while (nextIndex === currentIndex) {
        nextIndex = Math.floor(Math.random() * filteredCards.length);
      }
      
      setCurrentId(filteredCards[nextIndex].id);
    }, 200);
  };

  // Update mastery status of current active card
  const handleMarkStatus = (status: 'learned' | 'practicing', feedbackText: string) => {
    if (!activeCard) return;

    setCards((prevCards) =>
      prevCards.map((c) => {
        if (c.id === activeCard.id) {
          const isCorrect = status === 'learned';
          return {
            ...c,
            learnedStatus: status,
            rememberedCount: c.rememberedCount + (isCorrect ? 1 : 0),
            forgottenCount: c.forgottenCount + (isCorrect ? 0 : 1),
          };
        }
        return c;
      })
    );

    triggerNotification(feedbackText, status === 'learned' ? 'success' : 'info');
    
    // Move to next random card automatically after 1 second if available
    setTimeout(() => {
      handleNextRandom();
    }, 1000);
  };

  // Reset progress of the entire deck or selected card
  const handleResetProgress = () => {
    setCards((prevCards) =>
      prevCards.map((c) => ({
        ...c,
        learnedStatus: 'unlearned',
        rememberedCount: 0,
        forgottenCount: 0,
      }))
    );
    triggerNotification('รีเซ็ตสถิติความจำและการฝึกฝนทั้งหมดแล้ว!', 'success');
  };

  // Delete a card
  const handleDeleteCard = (cardId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('คุณต้องการลบคำศัพท์นี้ออกจากระบบใช่หรือไม่?')) {
      const cardToDelete = cards.find(c => c.id === cardId);
      setCards((prevCards) => prevCards.filter((c) => c.id !== cardId));
      triggerNotification(`ลบคำศัพท์ "${cardToDelete?.word}" สำเร็จ`, 'info');
    }
  };

  // Create native card
  const handleAddWordSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!newWord.trim() || !newTranslation.trim()) {
      triggerNotification('กรุณากรอกทั้งคำศัพท์และคำแปลภาษาไทย', 'error');
      return;
    }

    const finalCategory = newCategorySelection === 'ระบุหมวดหมู่ใหม่เอง' 
      ? (customCategory.trim() || 'หมวดหมู่ของฉัน')
      : newCategorySelection;

    const newCardObj: VocabCard = {
      id: `custom-${Date.now()}`,
      word: newWord.trim(),
      translation: newTranslation.trim(),
      partOfSpeech: newPartOfSpeech,
      category: finalCategory,
      example: newExample.trim() || undefined,
      exampleTranslation: newExampleTranslation.trim() || undefined,
      learnedStatus: 'unlearned',
      forgottenCount: 0,
      rememberedCount: 0,
      createdAt: new Date().toISOString(),
    };

    setCards((prev) => [newCardObj, ...prev]);
    
    // Reset inputs
    setNewWord('');
    setNewTranslation('');
    setNewExample('');
    setNewExampleTranslation('');
    setCustomCategory('');
    
    // Auto focus on the newly created card
    setCurrentId(newCardObj.id);
    setSelectedCategory('ทั้งหมด');
    setStatusFilter('all');
    setIsFlipped(false);
    
    triggerNotification(`เพิ่มศัพท์ใหม่ "${newCardObj.word}" เรียบร้อยแล้ว!`, 'success');
  };

  // Get dynamic unique categories from vocabulary stack
  const dynamicCategories = useMemo(() => {
    const list = new Set<string>(cards.map((c) => c.category));
    // Filter standard ones to arrange beautifully
    const customList = Array.from(list).filter((cat) => cat && !ALL_CATEGORIES.includes(cat));
    return [...ALL_CATEGORIES.filter((cat) => cat !== 'หมวดหมู่ของฉัน'), ...customList];
  }, [cards]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-indigo-100 selection:text-indigo-900 pb-12">
      
      {/* Dynamic Floating Toast Notifications */}
      {showNotification && (
        <div id="notification-toast" className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-5 py-4 rounded-xl shadow-xl transition-all duration-300 border animate-bounce ${
          showNotification.type === 'success' 
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
            : showNotification.type === 'error'
            ? 'bg-rose-50 border-rose-200 text-rose-800'
            : 'bg-indigo-50 border-indigo-200 text-indigo-800'
        }`}>
          {showNotification.type === 'success' && <CheckCircle className="w-5 h-5 text-emerald-600" />}
          {showNotification.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-600" />}
          {showNotification.type === 'info' && <Info className="w-5 h-5 text-indigo-600" />}
          <span className="font-medium text-sm md:text-base leading-snug">{showNotification.message}</span>
        </div>
      )}

      {/* Modern High-End Top Navigation Banner */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-40 backdrop-blur-md bg-white/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-indigo-600 to-violet-600 p-2.5 rounded-2xl shadow-indigo-200 shadow-md">
              <Brain className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-display font-bold tracking-tight text-slate-900 flex items-center gap-2">
                VocabFlip <span className="text-xs bg-indigo-50 text-indigo-600 border border-indigo-100 px-2.5 py-0.5 rounded-full font-sans font-medium">การ์ดคำศัพท์อัจฉริยะ</span>
              </h1>
              <p className="text-xs md:text-sm text-slate-500 font-sans mt-0.5">แก้ปัญหาความจำจำนานผ่านหลักการเรียนรู้เชิงรุก (Active Recall)</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={handleResetProgress}
              title="เริ่มทดสอบใหม่หมด"
              id="reset-stats-btn"
              className="flex items-center gap-2 text-xs md:text-sm bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-600 font-medium px-4 py-2.5 rounded-xl transition-all border border-slate-200"
            >
              <RotateCcw className="w-4 h-4" />
              รีเซ็ตประวัติฝึกฝน
            </button>
          </div>
        </div>
      </header>

      {/* Main Container Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: Deep Insight Research & Pain Points (col-span-4) */}
        <section id="insight-panel" className="lg:col-span-4 flex flex-col gap-6">
          
          {/* STAGE 1: Pain Point Panel */}
          <div className="bg-white border border-slate-200 shadow-[0_4px_20px_-4px_rgba(148,163,184,0.12)] rounded-3xl p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-rose-50/50 rounded-full blur-2xl -mr-6 -mt-6"></div>
            
            <div className="flex items-center gap-2.5 mb-4 text-rose-600">
              <div className="bg-rose-50 p-1.5 rounded-lg border border-rose-100">
                <AlertCircle className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-display font-bold tracking-tight text-slate-900">
                Stage 1 • Pain Point & Insight
              </h3>
            </div>
            
            <div className="space-y-4">
              <div className="bg-rose-50/50 rounded-2xl p-4 border border-rose-100/50">
                <span className="text-xs font-semibold text-rose-500 uppercase tracking-widest block mb-1">ปัญหาที่พบ (PAIN POINT)</span>
                <p className="text-sm text-slate-700 leading-relaxed font-sans">
                  "ท่องคำศัพท์ภาษาอังกฤษไม่เข้าหัว จดใส่สมุดก็จำไม่ได้ การอ่านผ่านตาอย่างเดียวทำให้จำได้ไม่นาน"
                </p>
                <div className="mt-3 text-xs text-rose-600/90 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>
                  ท่องศัพท์แบบ Passive (ไม่มีกระตุ้นนึกคำแปล)
                </div>
              </div>

              <div className="bg-indigo-50/50 rounded-2xl p-4 border border-indigo-100/50">
                <span className="text-xs font-semibold text-indigo-500 uppercase tracking-widest block mb-1">ความเข้าใจลึกซึ้ง (INSIGHT)</span>
                <p className="text-sm text-slate-700 leading-relaxed">
                  เนื่องจากการท่องแบบท่องจำเปล่า ๆ หรือการจดบันทึกเขียนมือลงสมุดเฉย ๆ ขาดการดึงความรู้กลับมาทดลองใช้ สมองจึงลืมทันทีเมื่อไม่เกิด <span className="font-semibold text-indigo-600">"การทดสอบตนเองดึงความรู้เชิงรุก (Active Recall)"</span> เพื่อประสานเส้นใยประสาท
                </p>
              </div>
            </div>
          </div>

          {/* STAGE 2: Idea & Solution Panel */}
          <div className="bg-white border border-slate-200 shadow-[0_4px_20px_-4px_rgba(148,163,184,0.12)] rounded-3xl p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-50/50 rounded-full blur-2xl -mr-6 -mt-6"></div>
            
            <div className="flex items-center gap-2.5 mb-4 text-emerald-600">
              <div className="bg-emerald-50 p-1.5 rounded-lg border border-emerald-100">
                <Lightbulb className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-display font-bold tracking-tight text-slate-900">
                Stage 2 • Idea & Solution
              </h3>
            </div>
            
            <div className="space-y-4">
              <div className="bg-emerald-50/50 rounded-2xl p-4 border border-emerald-100/50">
                <span className="text-xs font-semibold text-emerald-500 uppercase tracking-widest block mb-1">วิธีการแก้ไข (SOLUTION)</span>
                <p className="text-sm text-slate-700 leading-relaxed">
                  "อยากท่องศัพท์ให้จำได้ และได้เล่นสนุกไปด้วยแบบไม่น่าเบื่อ"
                </p>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/60 text-xs">
                <span className="font-semibold text-slate-700 block mb-2">กลไกกระตุ้นใน UI แอปพลิเคชัน:</span>
                <ul className="space-y-2 text-slate-600">
                  <li className="flex items-start gap-1.5">
                    <span className="text-emerald-500 text-sm mt-0.5">✔</span>
                    <span><strong>การเรียนรู้เชิงตั้งคำถาม:</strong> ซ่อนคำแปลไว้ด้านหลังการ์ด กระตุ้นให้สมองคิดตอบคำตอบก่อนพลิกดูเฉลย</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="text-emerald-500 text-sm mt-0.5">✔</span>
                    <span><strong>ระบบจัดหมวดหมู่คลังข้อมูล:</strong> ผู้เรียนกรองฝึกเฉพาะกลุ่มย่อยเพื่อเพิ่มโฟกัส และเพิ่มคำศัพท์ของตนเองได้สดใหม่ตลอดเวลา</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="text-emerald-500 text-sm mt-0.5">✔</span>
                    <span><strong>ประเมินความจำและการออกเสียง:</strong> ตรวจสอบเสียงอ่านสำเนียงแท้ผ่านระบบ Text-to-Speech</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Quick Stats Dashboard Summary */}
          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-3xl p-6 shadow-xl relative overflow-hidden">
            <div className="absolute -bottom-8 -right-8 w-24 h-24 bg-indigo-500/10 rounded-full blur-xl"></div>
            <h4 className="text-sm font-display font-bold tracking-wider text-indigo-300 uppercase mb-3 flex items-center gap-1.5">
              <Award className="w-4 h-4" /> สถิติการสะสมคำศัพท์
            </h4>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/5 rounded-xl p-3 border border-white/10">
                <span className="text-[10px] text-slate-300 block">คำศัพท์ทั้งหมดในระบบ</span>
                <span className="text-2xl font-display font-bold text-white">{stats.total} คำ</span>
              </div>
              <div className="bg-emerald-500/10 rounded-xl p-3 border border-emerald-500/20">
                <span className="text-[10px] text-emerald-300 block">จำได้แล้ว (Got it)</span>
                <span className="text-2xl font-display font-bold text-emerald-400">{stats.learned} คำ</span>
              </div>
              <div className="bg-amber-500/10 rounded-xl p-3 border border-amber-500/20">
                <span className="text-[10px] text-amber-300 block">กำลังทบทวน (Practicing)</span>
                <span className="text-2xl font-display font-bold text-amber-400">{stats.practicing} คำ</span>
              </div>
              <div className="bg-indigo-500/10 rounded-xl p-3 border border-indigo-500/20">
                <span className="text-[10px] text-indigo-300 block">อัตราการทายถูก (Accuracy)</span>
                <span className="text-2xl font-display font-bold text-indigo-400">{stats.accuracy}%</span>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Interactive Arena & Form (col-span-8) */}
        <section className="lg:col-span-8 flex flex-col gap-6">

          {/* Core Applet Wrapper */}
          <div className="bg-white border border-slate-200/90 shadow-[0_4px_30px_-6px_rgba(148,163,184,0.15)] rounded-3xl p-6 flex flex-col gap-6">
            
            {/* Category / Status Filters Block */}
            <div className="flex flex-col gap-4">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                <span className="text-sm font-bold tracking-tight text-slate-800 flex items-center gap-1.5">
                  <Layers className="w-4.5 h-4.5 text-indigo-600" />
                  เลือกหมวดหมู่คำศัพท์:
                </span>
                
                {/* Status Quick Filter (All, Unlearned, Practicing, Learned) */}
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs border border-slate-200 self-stretch md:self-auto justify-between">
                  <button
                    onClick={() => { setStatusFilter('all'); setIsFlipped(false); }}
                    className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                      statusFilter === 'all' 
                        ? 'bg-white text-indigo-600 shadow-sm' 
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    ทั้งหมด ({stats.total})
                  </button>
                  <button
                    onClick={() => { setStatusFilter('unlearned'); setIsFlipped(false); }}
                    className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                      statusFilter === 'unlearned' 
                        ? 'bg-white text-slate-700 shadow-sm' 
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    ยังไม่อ่าน ({stats.unlearned})
                  </button>
                  <button
                    onClick={() => { setStatusFilter('practicing'); setIsFlipped(false); }}
                    className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                      statusFilter === 'practicing' 
                        ? 'bg-amber-50 text-amber-700 shadow-sm border border-amber-100' 
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    กำลังทบทวน ({stats.practicing})
                  </button>
                  <button
                    onClick={() => { setStatusFilter('learned'); setIsFlipped(false); }}
                    className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                      statusFilter === 'learned' 
                        ? 'bg-emerald-50 text-emerald-700 shadow-sm border border-emerald-100' 
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    จำได้แล้ว ({stats.learned})
                  </button>
                </div>
              </div>

              {/* Scrollable Categories List */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none -mx-2 px-2 mask-linear">
                {dynamicCategories.map((category) => (
                  <button
                    key={category}
                    onClick={() => { setSelectedCategory(category); setIsFlipped(false); }}
                    className={`px-4 py-2 rounded-2xl text-xs font-semibold shrink-0 transition-all border ${
                      selectedCategory === category
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            {/* Main Interactive Deck Visualizer */}
            <div className="flex flex-col items-center justify-center py-4 bg-slate-50/50 rounded-2xl border border-slate-200/50 p-4 relative min-h-[420px]">
              
              {filteredCards.length > 0 && activeCard ? (
                <div className="w-full max-w-md flex flex-col items-center gap-5">
                  
                  {/* Card wrapper container with 3D perspective */}
                  <div 
                    onClick={() => setIsFlipped(!isFlipped)}
                    id={`flashcard-${activeCard.id}`}
                    className="w-full h-80 cursor-pointer perspective-1000 group active:scale-98 transition-transform duration-200"
                  >
                    {/* Inner rotating card card-shell */}
                    <div className={`w-full h-full relative transform-style-3d transition-transform duration-500 ${
                      isFlipped ? 'rotate-y-180' : ''
                    }`}>
                      
                      {/* CARD FRONT SIDE (English Word) */}
                      <div className="absolute inset-0 w-full h-full bg-white rounded-3xl border-2 border-slate-200 shadow-lg p-8 flex flex-col justify-between backface-hidden">
                        {/* Upper Info Row */}
                        <div className="flex items-center justify-between w-full">
                          <span className="text-xs font-bold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 uppercase tracking-wider font-mono">
                            {activeCard.category}
                          </span>
                          
                          <div className="flex items-center gap-2">
                            {activeCard.learnedStatus === 'learned' && (
                              <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100 flex items-center gap-1">
                                <Check className="w-3 h-3" /> จำได้แล้ว
                              </span>
                            )}
                            {activeCard.learnedStatus === 'practicing' && (
                              <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-100 flex items-center gap-1">
                                กำลังทบทวน
                              </span>
                            )}
                            <button
                              onClick={(e) => handleDeleteCard(activeCard.id, e)}
                              title="ลบคำศัพท์นี้"
                              className="p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                            >
                              <Trash2 className="w-3.8 h-3.8" />
                            </button>
                          </div>
                        </div>

                        {/* Centered Main Vocabulary Word */}
                        <div className="text-center my-auto flex flex-col items-center justify-center">
                          <h2 className="text-4xl md:text-5xl font-display font-extrabold tracking-tight text-slate-900 group-hover:text-indigo-600 transition-colors">
                            {activeCard.word}
                          </h2>
                          <div className="flex items-center gap-2 mt-3">
                            <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md font-medium italic">
                              {activeCard.partOfSpeech}
                            </span>
                            <button
                              onClick={(e) => handleSpeak(activeCard.word, e)}
                              title="ฟังการออกเสียง"
                              className="bg-indigo-50 hover:bg-indigo-100 active:bg-indigo-200 text-indigo-600 p-1.5 rounded-full transition-colors flex items-center justify-center shadow-sm"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Interactive Hint Indicator */}
                        <div className="w-full text-center border-t border-slate-100 pt-4 flex items-center justify-center gap-2 text-slate-400 text-xs">
                          <Sparkles className="w-4 h-4 text-amber-400" />
                          <span>คลิกที่การ์ดเพื่อพลิกดูคำแปลภาษาไทย 💡</span>
                        </div>
                      </div>

                      {/* CARD BACK SIDE (Thai Translation & Usage Example) */}
                      <div className="absolute inset-0 w-full h-full bg-slate-900 text-white rounded-3xl p-8 flex flex-col justify-between backface-hidden rotate-y-180 shadow-2xl border-2 border-indigo-500">
                        
                        {/* Upper Info Header Row */}
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-white/10 text-indigo-200 border border-white/5 uppercase">
                            คำเฉลยและวิธีใช้
                          </span>
                          
                          <span className="text-xs text-white/50 bg-white/5 px-2.5 py-0.5 rounded-full">
                            {activeCard.word} ({activeCard.partOfSpeech})
                          </span>
                        </div>

                        {/* Core Translation Detail */}
                        <div className="my-auto text-center flex flex-col items-center">
                          <h3 className="text-2xl md:text-3xl font-bold text-white tracking-wide border-b border-indigo-400/20 pb-4 px-2 w-full">
                            {activeCard.translation}
                          </h3>
                          
                          {/* Rich Context Example Context (if available) */}
                          {activeCard.example && (
                            <div className="mt-4 max-w-sm text-left bg-white/5 p-3.5 rounded-2xl border border-white/15">
                              <span className="text-[10px] font-semibold text-indigo-400 uppercase tracking-widest block mb-1">ตัวอย่างประโยค</span>
                              <p className="text-xs text-indigo-100 leading-relaxed font-sans">{activeCard.example}</p>
                              {activeCard.exampleTranslation && (
                                <p className="text-xs text-slate-400 mt-1 leading-normal italic font-sans">{activeCard.exampleTranslation}</p>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Tap to Flip Prompt */}
                        <div className="text-center text-white/40 text-xs flex items-center justify-center gap-1">
                          <span>คลิกอีกครั้งเพื่อพลิกกลับไปหน้าแรก 🔄</span>
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* Active Recall Interaction Controls (Only displays once flipped / is recommended to flip first) */}
                  <div className="w-full flex flex-col gap-3">
                    
                    {/* True Rote / Memory Evaluator Buttons */}
                    <div className="grid grid-cols-2 gap-3 w-full">
                      <button
                        onClick={() => handleMarkStatus('practicing', `ยังจำศัพท์ "${activeCard.word}" ไม่คล่อง จะนำสุ่มทวนใหม่บ่อย ๆ`)}
                        className="bg-rose-50 hover:bg-rose-100 active:bg-rose-200 text-rose-700 font-semibold py-3 px-4 rounded-2xl border border-rose-200/50 flex items-center justify-center gap-2 text-sm transition-all"
                      >
                        <XCircle className="w-5 h-5 text-rose-500" />
                        ฉันยังท่องไม่ค่อยได้ ❌
                      </button>

                      <button
                        onClick={() => handleMarkStatus('learned', `ทำได้ดีมาก! จำศัพท์ "${activeCard.word}" ได้อย่างสมบูรณ์แบบ`)}
                        className="bg-emerald-50 hover:bg-emerald-100 active:bg-emerald-200 text-emerald-700 font-semibold py-3 px-4 rounded-2xl border border-emerald-200/50 flex items-center justify-center gap-2 text-sm transition-all"
                      >
                        <CheckCircle className="w-5 h-5 text-emerald-500" />
                        ฉันเข้าใจจำได้แล้ว! 
                      </button>
                    </div>

                    {/* Next / Shuffle buttons */}
                    <div className="flex items-center gap-2 w-full">
                      <button
                        onClick={() => setIsFlipped(!isFlipped)}
                        className="bg-indigo-50 hover:bg-indigo-100 active:bg-indigo-200 text-indigo-700 text-xs font-semibold py-2.5 px-4 rounded-xl border border-indigo-100 transition-colors flex-1"
                      >
                        พลิกการ์ด (Flip Card)
                      </button>
                      
                      <button
                        onClick={handleNextRandom}
                        id="next-card-btn"
                        className="bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-semibold py-2.5 px-6 rounded-xl flex items-center justify-center gap-2 text-xs transition-colors shadow-indigo-100 shadow-md hover:shadow-indigo-200"
                      >
                        คำศัพท์ถัดไป (Next)
                        <Shuffle className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Card Status Track Counters under active layout */}
                  <div className="text-center text-slate-400 text-xs font-sans">
                    การคัดเลือกการ์ดใบที่ <span className="font-semibold text-slate-700"> {filteredCards.findIndex(c => c.id === activeCard.id) + 1} </span> จากทั้งหมด <span className="font-semibold text-slate-700">{filteredCards.length} ใบ</span> ในเกณฑ์คัดเลือกนี้
                  </div>

                </div>
              ) : (
                
                // Better Empty Deck State Visualizer
                <div className="text-center max-w-sm px-6 py-12 flex flex-col items-center">
                  <div className="bg-slate-100 p-4 rounded-full mb-4">
                    <BookOpen className="w-10 h-10 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-display font-bold text-slate-800">ไม่มีผลลัพธ์คำศัพท์</h3>
                  <p className="text-sm text-slate-500 mt-2">
                    ไม่พบคลิปการ์ดคำศัพท์สำหรับหมวดหมู่ <span className="font-semibold text-teal-600">"{selectedCategory}"</span> ในเงื่อนไขความจำ <span className="font-semibold text-indigo-600">"{statusFilter}"</span> นี้
                  </p>
                  
                  <div className="flex flex-col gap-2 mt-6 w-full">
                    <button
                      onClick={() => {
                        setSelectedCategory('ทั้งหมด');
                        setStatusFilter('all');
                      }}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs py-2 px-4 rounded-xl transition-all w-full shadow-sm"
                    >
                      ล้างตัวกรองหมวดหมู่ทั้งหมด
                    </button>
                    <a
                      href="#add-vocab-form"
                      className="bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 font-semibold text-xs py-2 px-4 rounded-xl transition-all"
                    >
                      พิมพ์เพิ่มศัพท์ใหม่ในคลัง
                    </a>
                  </div>
                </div>
              )}

            </div>

          </div>

          {/* Form to append Custom Vocabulary (Stage 2 Integration Flow) */}
          <div id="add-vocab-form" className="bg-white border border-slate-200 shadow-[0_4px_30px_-6px_rgba(148,163,184,0.15)] rounded-3xl p-6">
            <div className="flex items-center gap-2.5 mb-5 text-indigo-600 pb-4 border-b border-slate-100">
              <div className="bg-indigo-50 p-1.5 rounded-lg border border-indigo-100">
                <PlusCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-display font-bold tracking-tight text-slate-900">
                  เครื่องมือเพิ่มคำศัพท์ใหม่เข้าระบบ
                </h3>
                <p className="text-xs text-slate-500 font-sans">ป้อนคู่คำศัพท์เพื่อปรับประยุกต์บทเรียนในการ์ดพลิกให้ตรงใจคุณ</p>
              </div>
            </div>

            <form onSubmit={handleAddWordSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Word string */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="vocab-word" className="text-xs font-bold text-slate-700 uppercase tracking-widest flex items-center gap-1 z-10">
                    คำศัพท์ภาษาอังกฤษ <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="vocab-word"
                    value={newWord}
                    onChange={(e) => setNewWord(e.target.value)}
                    placeholder="เช่น Resilient, Ubiquitous, ..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-55/40 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 text-sm font-sans"
                    required
                  />
                </div>

                {/* Translation string */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="vocab-translation" className="text-xs font-bold text-slate-700 uppercase tracking-widest flex items-center gap-1 z-10">
                    คำแปลภาษาไทย <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="vocab-translation"
                    value={newTranslation}
                    onChange={(e) => setNewTranslation(e.target.value)}
                    placeholder="เช่น ซึ่งปรับตัวฟื้นสภาพได้รวดเร็ว, ..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-55/40 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 text-sm font-sans"
                    required
                  />
                </div>

              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Part of Speech select */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="vocab-part-of-speech" className="text-xs font-bold text-slate-700 uppercase tracking-widest z-10">
                    ชนิดของคำ (Part of Speech)
                  </label>
                  <select
                    id="vocab-part-of-speech"
                    value={newPartOfSpeech}
                    onChange={(e) => setNewPartOfSpeech(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 text-sm"
                  >
                    {PARTS_OF_SPEECH.map((pos) => (
                      <option key={pos} value={pos}>
                        {pos}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Category Selection Stack */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="vocab-category" className="text-xs font-bold text-slate-700 uppercase tracking-widest z-10">
                    เลือกหรือป้อนหมวดหมู่
                  </label>
                  <select
                    id="vocab-category"
                    value={newCategorySelection}
                    onChange={(e) => setNewCategorySelection(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 text-sm"
                  >
                    <option value="หมวดหมู่ของฉัน">หมวดหมู่ของฉัน (Default Custom)</option>
                    <option value="อารมณ์และความรู้สึก">อารมณ์และความรู้สึก</option>
                    <option value="การทำงานและธุรกิจ">การทำงานและธุรกิจ</option>
                    <option value="การเรียนและการสอบ">การเรียนและการสอบ</option>
                    <option value="เทคโนโลยี">เทคโนโลยี</option>
                    <option value="ชีวิตประจำวัน">ชีวิตประจำวัน</option>
                    <option value="ระบุหมวดหมู่ใหม่เอง">✏️ ระบุหมวดหมู่ใหม่ที่นี่...</option>
                  </select>
                </div>

              </div>

              {/* Conditional custom category string typing */}
              {newCategorySelection === 'ระบุหมวดหมู่ใหม่เอง' && (
                <div className="flex flex-col gap-1.5 bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100 animate-fadeIn">
                  <label htmlFor="custom-category-input" className="text-xs font-bold text-indigo-900 uppercase tracking-widest">
                    ระบุตัวหนังสือหมวดหมู่ใหม่ของคุณ
                  </label>
                  <input
                    type="text"
                    id="custom-category-input"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="เช่น ศัพท์สอบเตรียมตัวแต่งงาน, คำศัพท์วิทยาศาสตร์..."
                    className="w-full px-4 py-2.5 rounded-xl border border-indigo-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 text-sm"
                  />
                </div>
              )}

              {/* Example fields wrapper */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                
                {/* Example sentence */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="vocab-example" className="text-xs font-bold text-slate-700 uppercase tracking-widest flex items-center justify-between z-10">
                    <span>ประโยคตัวอย่างภาษาอังกฤษ (เลือกกรอกได้)</span>
                    <span className="text-[10px] text-slate-400 capitalize font-normal">Optional</span>
                  </label>
                  <input
                    type="text"
                    id="vocab-example"
                    value={newExample}
                    onChange={(e) => setNewExample(e.target.value)}
                    placeholder="เช่น She is highly resilient to stress."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-55/40 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 text-sm font-sans"
                  />
                </div>

                {/* Example translation text */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="vocab-example-trans" className="text-xs font-bold text-slate-700 uppercase tracking-widest flex items-center justify-between z-10">
                    <span>แปลประโยคตัวอย่างภาษาไทย (เลือกกรอกได้)</span>
                    <span className="text-[10px] text-slate-400 capitalize font-normal">Optional</span>
                  </label>
                  <input
                    type="text"
                    id="vocab-example-trans"
                    value={newExampleTranslation}
                    onChange={(e) => setNewExampleTranslation(e.target.value)}
                    placeholder="เช่น เธอมีความอดทนฟื้นสภาพต่อความเครียดได้อย่างดีเยี่ยม"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-55/40 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 text-sm font-sans"
                  />
                </div>

              </div>

              {/* Submit button */}
              <div className="pt-3">
                <button
                  type="submit"
                  id="add-word-submit-btn"
                  className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 select-none text-white font-bold py-3.5 px-6 rounded-2xl flex items-center justify-center gap-2 cursor-pointer transition-all duration-300 shadow-md shadow-indigo-100 hover:shadow-lg focus:outline-none"
                >
                  <Plus className="w-5 h-5" />
                  เพิ่มการ์ดคำศัพท์นี้เข้าไปในระบบเลย!
                </button>
              </div>

            </form>
          </div>

        </section>

      </main>

      {/* Humble aesthetic Credit Footer */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 pt-8 border-t border-slate-200/60 text-center text-slate-400 text-xs">
        <p className="">ลิขสิทธิ์ถูกต้อง © {new Date().getFullYear()} VocabFlip — ระบบการ์ดคำศัพท์อัจฉริยะแบบ Active Recall สำหรับนักเรียนทุกคน</p>
        <p className="mt-1">พัฒนาตามกรอบกระบวนการวิจัยและออกแบบทางจิตวิทยาการศึกษารูปแบบกระตุ้นความจำระยะยาว</p>
      </footer>

    </div>
  );
}
