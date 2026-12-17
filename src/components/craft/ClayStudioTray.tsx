import { useState } from 'react';
import type { ClayTokenShape } from '../../data/projects/schema';
import { TactileClayToken } from './TactileClayToken';

interface ClayPieceSpec {
  id: string;
  shape: ClayTokenShape;
  color: string;
  label: string;
  glyph: string;
  note: string;
}

const STUDIO_CLAY_PIECES: ClayPieceSpec[] = [
  {
    id: 'piece-s',
    shape: 'wave-disc',
    color: '#72B5CA',
    label: 'S 클레이 조각',
    glyph: 'S',
    note: '물결처럼 유연한 실시간 기술',
  },
  {
    id: 'piece-o',
    shape: 'star-blob',
    color: '#EDD16F',
    label: 'O 클레이 조각',
    glyph: 'O',
    note: '놀이처럼 즐거운 게임 실험',
  },
  {
    id: 'piece-n',
    shape: 'nib-pebble',
    color: '#A9C493',
    label: 'N 클레이 조각',
    glyph: 'N',
    note: '직접 깎아 만든 도구와 기록',
  },
  {
    id: 'piece-a',
    shape: 'stopwatch-pill',
    color: '#E7A29A',
    label: 'A 클레이 조각',
    glyph: 'A',
    note: '부원 각자의 개성이 모이는 공간',
  },
];

interface ClayStudioTrayProps {
  compact?: boolean;
}

/**
 * Interactive Handcrafted Clay & Paper Desk — used in About & Home Act V.
 * Visitors can press/squish, drag & stretch, or combine all 4 SONA clay letter tokens
 * to trigger a paper-collage stamp assembly!
 */
export function ClayStudioTray({ compact = false }: ClayStudioTrayProps) {
  const [touchedIds, setTouchedIds] = useState<string[]>([]);
  const [activeNote, setActiveNote] = useState<string>(
    '클레이 조각을 누르거나 당겨 보세요. 네 조각을 모두 만지면 스탬프가 완성됩니다.',
  );

  const handleTouch = (piece: ClayPieceSpec) => {
    setActiveNote(`${piece.glyph} — ${piece.note}`);
    setTouchedIds((prev) => (prev.includes(piece.id) ? prev : [...prev, piece.id]));
  };

  const allCombined = touchedIds.length === STUDIO_CLAY_PIECES.length;

  return (
    <div className={`clay-tray ${compact ? 'is-compact' : ''} ${allCombined ? 'is-combined' : ''}`}>
      <div className="clay-tray__header mono">
        <span>HANDCRAFTED CLAY DESK</span>
        <span>
          {touchedIds.length} / {STUDIO_CLAY_PIECES.length} PRESSED
        </span>
      </div>

      <div className="clay-tray__board">
        <div className="clay-tray__tokens">
          {STUDIO_CLAY_PIECES.map((piece) => {
            const pressed = touchedIds.includes(piece.id);
            return (
              <div
                key={piece.id}
                className={`clay-tray__slot ${pressed ? 'is-pressed' : ''}`}
              >
                <TactileClayToken
                  shape={piece.shape}
                  color={piece.color}
                  label={piece.label}
                  glyph={piece.glyph}
                  size={compact ? 86 : 116}
                  draggable
                  onSquish={() => handleTouch(piece)}
                />
              </div>
            );
          })}
        </div>

        <div className={`clay-tray__stamp-badge mono ${allCombined ? 'is-visible' : ''}`}>
          <span>SONA · YANGIL CODING COLLECTIVE · 2026</span>
        </div>
      </div>

      <div className="clay-tray__foot">
        <p role="status" className="clay-tray__note">{activeNote}</p>
        {touchedIds.length > 0 && (
          <button
            type="button"
            className="clay-tray__reset mono"
            onClick={() => {
              setTouchedIds([]);
              setActiveNote('클레이 조각을 다시 빚어 보세요.');
            }}
          >
            RESET
          </button>
        )}
      </div>
    </div>
  );
}
