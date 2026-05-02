'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

const FONTS = ['AK', 'BK', 'CK', 'DK', 'EK', 'FK', 'GK'];

const BACKGROUNDS = Array.from({ length: 40 }, (_, i) => ({
  id: i + 1,
  label: `${i + 1}`,
  src: `/backgrounds/${i + 1}.jpg`,
}));

const FONT_SIZE_OPTIONS = [18, 20, 22, 24, 26, 28, 30, 32, 36, 40, 48];
const LINE_HEIGHT_OPTIONS = [1.4, 1.6, 1.8, 2.0, 2.2, 2.5];
const TEXT_COLOR_OPTIONS = [
  '#000000', '#333333', '#555555', '#8B4513', '#2F4F4F',
  '#1a1a2e', '#16213e', '#0f3460', '#533483', '#e94560',
  '#ffffff', '#f5f5dc', '#ffefd5', '#fff8dc',
];

export default function Home() {
  const [text, setText] = useState('');
  const [font, setFont] = useState('AK');
  const [bgId, setBgId] = useState(1);
  const [fontSize, setFontSize] = useState(28);
  const [lineHeight, setLineHeight] = useState(1.8);
  const [textColor, setTextColor] = useState('#333333');
  const [textAlign, setTextAlign] = useState<'left' | 'center' | 'right'>('center');
  const [padding, setPadding] = useState(60);
  const [exporting, setExporting] = useState(false);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [bgLoaded, setBgLoaded] = useState<Record<number, boolean>>({});
  const [showFontPicker, setShowFontPicker] = useState(false);
  const [showBgPicker, setShowBgPicker] = useState(false);
  const [showStylePanel, setShowStylePanel] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Load fonts
  useEffect(() => {
    const loadFonts = async () => {
      try {
        const fontPromises = FONTS.map(async (f) => {
          try {
            const ff = new FontFace(f, `url(/fonts/${f}.woff2)`);
            await ff.load();
            document.fonts.add(ff);
          } catch {
            console.warn(`Font ${f} not available`);
          }
        });
        await Promise.all(fontPromises);
      } catch (e) {
        console.warn('Some fonts failed to load:', e);
      }
      setFontsLoaded(true);
    };
    loadFonts();
  }, []);

  // Preload background images
  useEffect(() => {
    BACKGROUNDS.forEach((bg) => {
      const img = new Image();
      img.src = bg.src;
      img.onload = () => setBgLoaded((prev) => ({ ...prev, [bg.id]: true }));
      img.onerror = () => setBgLoaded((prev) => ({ ...prev, [bg.id]: false }));
    });
  }, []);

  const selectedBg = BACKGROUNDS.find((b) => b.id === bgId);

  const handleExport = useCallback(async () => {
    if (!text.trim()) return;
    setExporting(true);

    try {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const WIDTH = 1344;
      const HEIGHT = 768;
      canvas.width = WIDTH;
      canvas.height = HEIGHT;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Draw background
      try {
        const bgImg = new Image();
        bgImg.crossOrigin = 'anonymous';
        bgImg.src = selectedBg?.src || '';
        await new Promise<void>((resolve, reject) => {
          bgImg.onload = () => resolve();
          bgImg.onerror = () => reject();
        });
        ctx.drawImage(bgImg, 0, 0, WIDTH, HEIGHT);
      } catch {
        // Fallback gradient
        const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
        gradient.addColorStop(0, '#667eea');
        gradient.addColorStop(1, '#764ba2');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }

      // Draw text
      ctx.font = `${fontSize * 2}px "${font}"`;
      ctx.fillStyle = textColor;
      ctx.textAlign = textAlign;
      ctx.textBaseline = 'top';

      const maxLineWidth = WIDTH - padding * 2;
      const lh = fontSize * 2 * lineHeight;
      const lines: string[] = [];

      // Split by explicit newlines first
      const paragraphs = text.split('\n');
      for (const para of paragraphs) {
        if (para === '') {
          lines.push('');
          continue;
        }
        // Word wrap
        let currentLine = '';
        for (let i = 0; i < para.length; i++) {
          const testLine = currentLine + para[i];
          const metrics = ctx.measureText(testLine);
          if (metrics.width > maxLineWidth && currentLine !== '') {
            lines.push(currentLine);
            currentLine = para[i];
          } else {
            currentLine = testLine;
          }
        }
        if (currentLine) lines.push(currentLine);
      }

      const totalTextHeight = lines.length * lh;
      let startY = (HEIGHT - totalTextHeight) / 2;

      let xPos: number;
      if (textAlign === 'left') xPos = padding;
      else if (textAlign === 'right') xPos = WIDTH - padding;
      else xPos = WIDTH / 2;

      lines.forEach((line, index) => {
        ctx.fillText(line, xPos, startY + index * lh);
      });

      // Export
      const link = document.createElement('a');
      link.download = `peilin-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setExporting(false);
    }
  }, [text, font, bgId, fontSize, lineHeight, textColor, textAlign, padding, selectedBg]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-slate-200/60 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center text-white font-bold text-sm shadow-lg">
              佩
            </div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-violet-600 to-pink-600 bg-clip-text text-transparent">
              佩林
            </h1>
          </div>
          <button
            onClick={handleExport}
            disabled={!text.trim() || exporting}
            className="px-5 py-2.5 bg-gradient-to-r from-violet-500 to-pink-500 text-white rounded-full font-medium text-sm shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-40 disabled:hover:scale-100 disabled:cursor-not-allowed"
          >
            {exporting ? '导出中...' : '导出图片'}
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 flex flex-col lg:flex-row gap-6">
        {/* Left: Controls */}
        <div className="lg:w-[380px] flex-shrink-0 space-y-4">
          {/* Text Input */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-5">
            <label className="block text-sm font-semibold text-slate-700 mb-2">输入文字</label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="在这里输入你想转换的文字..."
              className="w-full h-40 px-4 py-3 rounded-xl border border-slate-200 focus:border-violet-400 focus:ring-2 focus:ring-violet-100 outline-none resize-none text-sm text-slate-700 placeholder:text-slate-400 transition-all"
            />
          </div>

          {/* Font Picker */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-5">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-semibold text-slate-700">字体</label>
              <button
                onClick={() => setShowFontPicker(!showFontPicker)}
                className="text-xs text-violet-500 hover:text-violet-700"
              >
                {showFontPicker ? '收起' : '展开全部'}
              </button>
            </div>
            <div className="flex gap-2 flex-wrap">
              {FONTS.map((f) => (
                <button
                  key={f}
                  onClick={() => setFont(f)}
                  className={`px-4 py-2 rounded-xl text-sm border transition-all ${
                    font === f
                      ? 'bg-gradient-to-r from-violet-500 to-pink-500 text-white border-transparent shadow-md'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-violet-300'
                  }`}
                  style={{ fontFamily: fontsLoaded ? `"${f}", sans-serif` : 'sans-serif' }}
                >
                  {f}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-400">
              预览: <span style={{ fontFamily: `"${font}", sans-serif`, fontSize: '16px' }}>{text.slice(0, 20) || '示例文字'}</span>
            </p>
          </div>

          {/* Background Picker */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-5">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-semibold text-slate-700">背景</label>
              <button
                onClick={() => setShowBgPicker(!showBgPicker)}
                className="text-xs text-violet-500 hover:text-violet-700"
              >
                {showBgPicker ? '收起' : '展开全部'}
              </button>
            </div>
            {selectedBg && (
              <div className="mb-3 rounded-xl overflow-hidden border border-slate-200 aspect-[16/9]">
                <img
                  src={selectedBg.src}
                  alt={`背景 ${selectedBg.id}`}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '';
                    (e.target as HTMLImageElement).style.background = 'linear-gradient(135deg, #667eea, #764ba2)';
                  }}
                />
              </div>
            )}
            {showBgPicker && (
              <div className="grid grid-cols-5 gap-2 max-h-[240px] overflow-y-auto pr-1">
                {BACKGROUNDS.map((bg) => (
                  <button
                    key={bg.id}
                    onClick={() => setBgId(bg.id)}
                    className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                      bgId === bg.id
                        ? 'border-violet-500 shadow-md scale-105'
                        : 'border-slate-200 hover:border-violet-300'
                    }`}
                  >
                    <img
                      src={bg.src}
                      alt={`背景 ${bg.id}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.background = 'linear-gradient(135deg, #667eea, #764ba2)';
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
            {!showBgPicker && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setBgId(Math.max(1, bgId - 1))}
                  className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition-colors"
                >
                  ‹
                </button>
                <span className="text-sm text-slate-600 flex-1 text-center">
                  {bgId} / {BACKGROUNDS.length}
                </span>
                <button
                  onClick={() => setBgId(Math.min(BACKGROUNDS.length, bgId + 1))}
                  className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition-colors"
                >
                  ›
                </button>
              </div>
            )}
          </div>

          {/* Style Panel */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-5">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-semibold text-slate-700">样式</label>
              <button
                onClick={() => setShowStylePanel(!showStylePanel)}
                className="text-xs text-violet-500 hover:text-violet-700"
              >
                {showStylePanel ? '收起' : '展开'}
              </button>
            </div>
            {showStylePanel && (
              <div className="space-y-4">
                {/* Font Size */}
                <div>
                  <label className="text-xs text-slate-500 mb-1 block">字号: {fontSize}px</label>
                  <input
                    type="range"
                    min={18}
                    max={48}
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    className="w-full accent-violet-500"
                  />
                </div>
                {/* Line Height */}
                <div>
                  <label className="text-xs text-slate-500 mb-1 block">行高: {lineHeight}</label>
                  <input
                    type="range"
                    min={1.4}
                    max={2.5}
                    step={0.1}
                    value={lineHeight}
                    onChange={(e) => setLineHeight(Number(e.target.value))}
                    className="w-full accent-violet-500"
                  />
                </div>
                {/* Padding */}
                <div>
                  <label className="text-xs text-slate-500 mb-1 block">边距: {padding}px</label>
                  <input
                    type="range"
                    min={20}
                    max={120}
                    value={padding}
                    onChange={(e) => setPadding(Number(e.target.value))}
                    className="w-full accent-violet-500"
                  />
                </div>
                {/* Text Align */}
                <div>
                  <label className="text-xs text-slate-500 mb-1 block">对齐</label>
                  <div className="flex gap-2">
                    {(['left', 'center', 'right'] as const).map((align) => (
                      <button
                        key={align}
                        onClick={() => setTextAlign(align)}
                        className={`flex-1 py-2 rounded-lg text-xs border transition-all ${
                          textAlign === align
                            ? 'bg-violet-500 text-white border-transparent'
                            : 'bg-slate-50 text-slate-500 border-slate-200 hover:border-violet-300'
                        }`}
                      >
                        {align === 'left' ? '左对齐' : align === 'center' ? '居中' : '右对齐'}
                      </button>
                    ))}
                  </div>
                </div>
                {/* Text Color */}
                <div>
                  <label className="text-xs text-slate-500 mb-1 block">文字颜色</label>
                  <div className="flex gap-1.5 flex-wrap">
                    {TEXT_COLOR_OPTIONS.map((c) => (
                      <button
                        key={c}
                        onClick={() => setTextColor(c)}
                        className={`w-7 h-7 rounded-full border-2 transition-all ${
                          textColor === c ? 'border-violet-500 scale-110' : 'border-slate-200'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Preview */}
        <div className="flex-1 space-y-4">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-5">
            <label className="block text-sm font-semibold text-slate-700 mb-3">预览</label>
            <div
              ref={previewRef}
              className="relative w-full aspect-[16/9] rounded-xl overflow-hidden border border-slate-200 shadow-inner"
            >
              {/* Background */}
              <img
                src={selectedBg?.src || ''}
                alt=""
                className="absolute inset-0 w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
              {/* Fallback gradient if no bg image */}
              {!selectedBg && (
                <div className="absolute inset-0 bg-gradient-to-br from-violet-400 to-pink-400" />
              )}
              {/* Text overlay */}
              <div
                className="absolute inset-0 flex items-center justify-center"
                style={{ padding: `${padding / 1344 * 100}%` }}
              >
                <div
                  className="w-full whitespace-pre-wrap break-words"
                  style={{
                    fontFamily: `"${font}", sans-serif`,
                    fontSize: `${fontSize * 0.5}px`,
                    lineHeight: lineHeight,
                    color: textColor,
                    textAlign: textAlign,
                  }}
                >
                  {text || '在这里输入文字...'}
                </div>
              </div>
            </div>
          </div>

          {/* Quick tips */}
          <div className="bg-violet-50 rounded-2xl p-4 border border-violet-100">
            <p className="text-xs text-violet-600 leading-relaxed">
              💡 提示：点击「展开全部」可查看所有字体/背景。点击「导出图片」会生成 1344×768 的高清 PNG 图片。
            </p>
          </div>
        </div>
      </main>

      {/* Hidden canvas for export */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
