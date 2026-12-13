import { useParams } from 'react-router-dom';
import { NotFoundBlock, useTitle } from '../components/ui';
import { kwd } from '../lib/format';
import { useSettings } from '../lib/queries';
import { t } from '../i18n';

/**
 * Footer pages. The wording is a starting draft: replace it with the client's approved text
 * (the designs link to these pages but do not include their content).
 */
function useContent() {
  const s = useSettings().data;
  const fee = s ? kwd(s.delivery_fee) : '';
  const free = s && Number(s.free_shipping_threshold) > 0 ? kwd(s.free_shipping_threshold) : null;
  return {
    about: {
      title: t('من نحن'),
      body: (
        <>
          <p>{t('دار وجد مكتبة كويتية للكتب المطبوعة. نختار الروايات والشعر وكتب تطوير الذات والكتب الإنجليزية بعناية، ونوصلها إلى القراء في جميع مناطق الكويت.')}</p>
          <p>{t('نشارك أيضاً في معارض الكتب، ونرحب بالكتّاب الذين يبحثون عن دار تنشر أعمالهم.')}</p>
        </>
      ),
    },
    shipping: {
      title: t('التوصيل'),
      body: (
        <>
          <p>{t('نوصل الطلبات داخل الكويت فقط، إلى جميع المحافظات، خلال يوم إلى يومي عمل من تأكيد الدفع.')}</p>
          <p>{s?.delivery_by_area ? t('تختلف رسوم التوصيل حسب المنطقة وتظهر عند اختيار العنوان في صفحة الدفع') : <>{t('رسوم التوصيل')} <span className="num">{fee}</span></>}{free && <> {t('والتوصيل مجاني للطلبات التي تزيد قيمتها على')} <span className="num">{free}</span></>}.</p>
          <p>{t('تصلك رسالة بالبريد الإلكتروني عندما يخرج طلبك مع المندوب.')}</p>
        </>
      ),
    },
    returns: {
      title: t('الاستبدال والاسترجاع'),
      body: (
        <>
          <p>{t('إذا وصلك كتاب تالف أو غير الكتاب الذي طلبته، تواصل معنا خلال ٧ أيام من الاستلام وسنستبدله أو نعيد المبلغ.')}</p>
          <p>{t('يُعاد المبلغ إلى وسيلة الدفع نفسها التي استخدمتها عند الطلب.')}</p>
          <p>{t('يمكنك إلغاء الطلب من حسابك قبل إتمام الدفع، أو بالتواصل معنا قبل شحنه.')}</p>
        </>
      ),
    },
    terms: {
      title: t('الشروط والأحكام'),
      body: (
        <>
          <p>{t('الأسعار المعروضة بالدينار الكويتي وتشمل جميع الرسوم عدا التوصيل.')}</p>
          <p>{t('يُعد الطلب مؤكداً بعد نجاح عملية الدفع الإلكتروني. نحتفظ بالحق في إلغاء الطلب وإعادة المبلغ كاملاً إذا تعذر توفير الكتاب.')}</p>
          <p>{t('الدفع يتم عبر بوابة Tap الآمنة، ولا نحتفظ ببيانات بطاقتك.')}</p>
        </>
      ),
    },
    privacy: {
      title: t('سياسة الخصوصية'),
      body: (
        <>
          <p>{t('نستخدم اسمك وبريدك ورقم جوالك وعنوانك فقط لتوصيل طلباتك والتواصل معك بشأنها.')}</p>
          <p>{t('لا نبيع بياناتك ولا نشاركها مع أي طرف ثالث سوى شركة التوصيل وبوابة الدفع بالقدر اللازم لإتمام طلبك.')}</p>
          <p>{t('يمكنك طلب حذف حسابك وبياناتك في أي وقت عبر صفحة تواصل معنا.')}</p>
        </>
      ),
    },
  } as Record<string, { title: string; body: React.ReactNode }>;
}

export function StaticPage() {
  const { page = '' } = useParams();
  const content = useContent()[page];
  useTitle(content?.title);
  if (!content) return <div className="container page"><NotFoundBlock /></div>;
  return (
    <div className="container page">
      <div className="prose">
        <h1 style={{ marginBottom: 16 }}>{content.title}</h1>
        {content.body}
      </div>
    </div>
  );
}
