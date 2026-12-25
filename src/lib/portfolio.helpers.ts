export const categories = ['ميني ساندويتش', 'مناسبات', 'أعراس', 'بوكسات ضيافة'] as const;

const localVariants: Record<string, { w: number; suffix: string }[]> = {
  'n-bites-8.jpg': [{ w: 640, suffix: '-640' }, { w: 768, suffix: '-768' }, { w: 960, suffix: '-960' }],
  'n-bites-7.jpg': [{ w: 400, suffix: '-400' }],
  'n-bites-2.jpg': [{ w: 360, suffix: '-360' }],
  'n-bites-0.jpg': [{ w: 256, suffix: '-256' }],
};

export function optimizedImage(url: string, width = 800): string {
  if (url.includes('res.cloudinary.com/')) return url.replace('/image/upload/', `/image/upload/f_auto,q_auto,w_${width}/`);
  if (url.startsWith('/__l5e/assets-v1/')) {
    const name = url.slice(url.lastIndexOf('/') + 1);
    const list = localVariants[name];
    if (list) {
      const pick = list.find(v => v.w >= width);
      if (pick) return `${url.slice(0, url.length - name.length)}${name.replace(/\.jpg$/, `${pick.suffix}.jpg`)}`;
    }
  }
  return url;
}

export function whatsappUrl(item?: { id: string; title: string; category: string }, origin = ''): string {
  const number = import.meta.env['VITE_WHATSAPP_NUMBER'] || '201002640975';
  const text = item ? `مرحباً N Bites (mini_by_n)، أرغب بحجز طلب مشابه لـ: ${item.title}\nالتصنيف: ${item.category}\n${origin}/?item=${item.id}` : 'مرحباً N Bites (mini_by_n)، أرغب بتنسيق طلب لمناسبتي. ما التفاصيل المتاحة؟';
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function metadata(title: string, description: string) {
  return { meta: [{ title }, { name: 'description', content: description }, { property: 'og:title', content: title }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] };
}
