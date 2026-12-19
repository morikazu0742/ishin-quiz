import bag from '../assets/gift-bag.png';
import bagOpen from '../assets/gift-bag-open.png';
import furoshiki from '../assets/gift-furoshiki.png';
import furoshikiOpen from '../assets/gift-furoshiki-open.png';

const ART = {
  furoshiki: [furoshiki, 71, 57],
  furoshikiOpen: [furoshikiOpen, 86, 55],
  bag: [bag, 61, 79],
  bagOpen: [bagOpen, 61, 81],
} as const;

const PAPER_BAG = new Set(['eng', 'ol', 'jk', 'kid', 'univ', 'tokyo', 'osaka', 'rei', 'luna']);

export const giftKind = (char?: string) => (char && PAPER_BAG.has(char) ? 'bag' : 'furoshiki');

/** お礼の品の包み。若い人・都会の人は紙袋、それ以外は風呂敷で持ってくる。scale は元絵1ドットあたりの px */
export function Gift({ char, open = false, scale, className }: { char?: string; open?: boolean; scale: number; className?: string }) {
  const kind = giftKind(char);
  const [src, w, h] = ART[open ? (`${kind}Open` as const) : kind];
  return <img className={`gift ${className ?? ''}`} src={src} alt="" width={w * scale} height={h * scale} />;
}
