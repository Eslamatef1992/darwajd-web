import type { Book, Home, ShelfColor } from '../api/types';
import { isEn } from '../i18n';

/**
 * The home page content from the design, used only while the shop has no published books.
 * Covers are bundled in public/img/sample. Sample books are marked `sample` and are not orderable:
 * their links go to the full book list instead.
 */
let nextId = -1;
function book(
  title_ar: string, title_en: string, cover: string, price: string, shelf: ShelfColor,
  author: [string, string], extra: Partial<Book & { description: string | null }> = {},
): Book & { description: string | null } {
  const cats: Record<ShelfColor, [string, string]> = {
    novels: ['روايات', 'Novels'], poetry: ['شعر ونصوص', 'Poetry'], self_development: ['تطوير ذات', 'Self-development'], english: ['English Books', 'English Books'],
  };
  return {
    id: nextId--, title_ar, title_en, slug: '', price, sale_price: null, final_price: price, on_sale: false,
    stock_status: 'in', max_quantity: 10, cover_url: `/img/sample/${cover}.jpg`, format: null, pages: null, isbn: null,
    author_id: null, author_name: author[0], author_name_en: author[1], author_slug: null,
    category_id: null, category_name: cats[shelf][0], category_name_en: cats[shelf][1], category_slug: null, shelf_color: shelf,
    rating: null, review_count: 0, created_at: '2026-12-01T00:00:00Z', description: null, sample: true, ...extra,
  };
}
function offer(title_ar: string, title_en: string, cover: string, was: string, now: string, shelf: ShelfColor) {
  return book(title_ar, title_en, cover, was, shelf, ['', ''], { sale_price: now, final_price: now, on_sale: true, author_name: null, author_name_en: null });
}

const lail = book('ليل الكويت الطويل', 'The Long Kuwaiti Night', 'city', '2.900', 'novels', ['خالد البدر', 'Khaled Al-Badr'], {
  pages: 312, format: isEn ? 'First edition' : 'طبعة أولى',
  description: isEn
    ? 'A novel about a city that changes every night, and people who never forget the sea. A warm story of memory, old houses and lights that never go out.'
    : 'رواية عن مدينة تتغيّر كل ليلة، وعن ناس لا ينسون البحر. حكاية دافئة عن الذاكرة، والبيوت القديمة، والأضواء التي لا تنطفئ.',
});
const rain = book('حين يعود المطر', 'When the Rain Returns', 'rain', '5.000', 'novels', ['', '']);
const dhow = book('بحر بلا شاطئ', 'A Sea Without a Shore', 'dhow', '2.750', 'poetry', ['يوسف الكندري', 'Yousef Al-Kandari']);

export const sampleHome: Home = {
  featured: lail,
  spotlight: book('رسائل إلى الصباح', 'Letters to the Morning', 'sunset', '3.100', 'poetry', ['مريم الشمري', 'Maryam Al-Shammari'], {
    description: isEn ? 'Every morning, a letter…\nand the sea is the postman.' : 'كل صباح رسالة…\nوالبحر ساعي البريد.',
  }),
  bestsellers: [
    lail,
    book('ظلال المدينة القديمة', 'Shadows of the Old City', 'alley', '3.500', 'novels', ['سارة العنزي', 'Sara Al-Enezi']),
    book('خطوة كل يوم', 'A Step Every Day', 'path', '4.200', 'self_development', ['فهد الرشيدي', 'Fahad Al-Rashidi']),
    dhow,
  ],
  new_arrivals: [rain, dhow],
  offers: [
    offer('ضباب الصبح', 'Morning Mist', 'sunset', '3.100', '2.325', 'poetry'),
    offer('حين يعود المطر', 'When the Rain Returns', 'rain', '5.000', '3.750', 'novels'),
    offer('هدوء العقل', 'A Calm Mind', 'lake', '4.400', '3.300', 'self_development'),
    offer('دفتر التأملات', 'The Reflections Notebook', 'coffee', '3.600', '2.700', 'self_development'),
    offer('خطوة كل يوم', 'A Step Every Day', 'path', '5.600', '4.200', 'self_development'),
  ],
  shelves: [],
};

/** Book counts shown on the shelf spines in the design. */
export const sampleCounts: Record<string, number> = { novels: 312, poetry: 96, self_development: 205, english: 64 };

/** Link for a book card: samples open the full list. */
export const bookHref = (b: Book) => (b.sample ? '/books' : `/books/${b.slug}`);
