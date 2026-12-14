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

type Row = [ar: string, en: string, cover: string, price: string, author: [string, string], sale?: string, extra?: Partial<Book>];
const rows: Record<ShelfColor, Row[]> = {
  novels: [
    ['ليل الكويت الطويل', 'The Long Kuwaiti Night', 'city', '2.900', ['خالد البدر', 'Khaled Al-Badr']],
    ['ظلال المدينة القديمة', 'Shadows of the Old City', 'alley', '3.500', ['سارة العنزي', 'Sara Al-Enezi']],
    ['حين يعود المطر', 'When the Rain Returns', 'rain', '5.000', ['دينا المطيري', 'Dina Al-Mutairi'], '3.750'],
    ['بيت على السيف', 'A House on the Shore', 'dhow', '3.250', ['منيرة الحربي', 'Munira Al-Harbi'], '2.440'],
    ['قهوة العصر', 'Afternoon Coffee', 'coffee', '2.500', ['حصة العتيبي', 'Hessa Al-Otaibi'], '2.000'],
    ['طريق الجهراء', 'The Jahra Road', 'path', '3.900', ['ناصر الفيلكاوي', 'Nasser Al-Failakawi'], undefined, { stock_status: 'out' }],
    ['آخر رسالة', 'The Last Letter', 'sunset', '2.750', ['دانة القطان', 'Dana Al-Qattan']],
    ['ضباب الصبح', 'Morning Mist', 'lake', '3.100', ['بدر المطوع', 'Bader Al-Mutawa'], '2.325'],
  ],
  poetry: [
    ['رسائل إلى الصباح', 'Letters to the Morning', 'sunset', '3.100', ['مريم الشمري', 'Maryam Al-Shammari'], undefined, { sample_badge: 'new' }],
    ['بحر بلا شاطئ', 'A Sea Without a Shore', 'dhow', '2.750', ['يوسف الكندري', 'Yousef Al-Kandari'], undefined, { sample_badge: 'best' }],
    ['ضوء على الماء', 'Light on the Water', 'city', '2.900', ['نوف الصباح', 'Nouf Al-Sabah']],
    ['مطر الشتاء', 'Winter Rain', 'rain', '3.400', ['دانة القطان', 'Dana Al-Qattan'], '2.550'],
    ['أزقّة الحنين', 'Alleys of Longing', 'alley', '2.600', ['سالم الرشيد', 'Salem Al-Rasheed']],
    ['دلّة وفنجان', 'A Pot and a Cup', 'coffee', '2.250', ['حصة العتيبي', 'Hessa Al-Otaibi']],
    ['ضفاف هادئة', 'Quiet Banks', 'lake', '3.000', ['بدر المطوع', 'Bader Al-Mutawa'], undefined, { stock_status: 'out' }],
    ['خطى المساء', 'Evening Steps', 'path', '2.800', ['منيرة الحربي', 'Munira Al-Harbi']],
  ],
  self_development: [
    ['خطوة كل يوم', 'A Step Every Day', 'path', '4.200', ['فهد الرشيدي', 'Fahad Al-Rashidi'], undefined, { sample_badge: 'best' }],
    ['هدوء العقل', 'A Calm Mind', 'lake', '4.400', ['ريم المطيري', 'Reem Al-Mutairi'], '3.300'],
    ['دفتر التأملات', 'The Reflections Notebook', 'coffee', '3.600', ['عبدالله الصالح', 'Abdullah Al-Saleh'], '2.700'],
    ['صباح جديد', 'A New Morning', 'sunset', '3.900', ['نور العنزي', 'Noor Al-Enezi'], undefined, { sample_badge: 'new' }],
    ['ضوء في المدينة', 'Light in the City', 'city', '4.000', ['خالد البدر', 'Khaled Al-Badr']],
    ['بعد المطر', 'After the Rain', 'rain', '3.500', ['دينا المطيري', 'Dina Al-Mutairi'], undefined, { stock_status: 'out' }],
    ['أبحر بهدوء', 'Sail Calmly', 'dhow', '3.750', ['يوسف القطان', 'Yousef Al-Qattan']],
    ['عادات صغيرة', 'Small Habits', 'alley', '3.250', ['سارة العنزي', 'Sara Al-Enezi']],
  ],
  english: [
    ['The Long Kuwaiti Night', 'The Long Kuwaiti Night', 'city', '3.900', ['Khaled Al-Badr', 'Khaled Al-Badr'], undefined, { sample_badge: 'new' }],
    ['The Pearl Diver', 'The Pearl Diver', 'alley', '4.000', ['Fatma Al-Sabah', 'Fatma Al-Sabah'], undefined, { sample_badge: 'best' }],
    ['Letters from Failaka', 'Letters from Failaka', 'rain', '4.250', ['Yousef Al-Qattan', 'Yousef Al-Qattan']],
    ['Salt and Saffron', 'Salt and Saffron', 'dhow', '3.900', ['Reem Al-Mutairi', 'Reem Al-Mutairi']],
    ['The Last Dhow', 'The Last Dhow', 'coffee', '4.500', ['Ahmad Al-Shatti', 'Ahmad Al-Shatti']],
    ['Desert Lights', 'Desert Lights', 'path', '3.750', ['Noor Al-Enezi', 'Noor Al-Enezi'], undefined, { stock_status: 'out' }],
    ['A House by the Sea', 'A House by the Sea', 'sunset', '4.000', ['Munira Al-Harbi', 'Munira Al-Harbi']],
    ['Small Habits, Big Days', 'Small Habits, Big Days', 'lake', '3.500', ['Abdullah Al-Saleh', 'Abdullah Al-Saleh']],
  ],
};

/** Eight design sample books for a category page that has no books yet. */
export function sampleShelf(shelf: ShelfColor): Book[] {
  return rows[shelf].map(([ar, en, cover, price, author, sale, extra]) =>
    book(ar, en, cover, price, shelf, author, sale ? { sale_price: sale, final_price: sale, on_sale: true, ...extra } : extra));
}

/** Default banner photo per category (bundled); an image uploaded in admin replaces it. */
export const defaultBanner = (shelf: ShelfColor | null | undefined) => (shelf ? `/img/banners/${shelf}.jpg` : null);
