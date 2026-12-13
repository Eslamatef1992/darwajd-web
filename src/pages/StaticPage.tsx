import { useParams } from 'react-router-dom';
import { NotFoundBlock, useTitle } from '../components/ui';
import { kwd } from '../lib/format';
import { useSettings } from '../lib/queries';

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
      title: 'من نحن',
      body: (
        <>
          <p>دار وجد مكتبة كويتية للكتب المطبوعة. نختار الروايات والشعر وكتب تطوير الذات والكتب الإنجليزية بعناية، ونوصلها إلى القراء في جميع مناطق الكويت.</p>
          <p>نشارك أيضاً في معارض الكتب، ونرحب بالكتّاب الذين يبحثون عن دار تنشر أعمالهم.</p>
        </>
      ),
    },
    shipping: {
      title: 'التوصيل',
      body: (
        <>
          <p>نوصل الطلبات داخل الكويت فقط، إلى جميع المحافظات، خلال يوم إلى يومي عمل من تأكيد الدفع.</p>
          <p>رسوم التوصيل <span className="num">{fee}</span>{free && <> والتوصيل مجاني للطلبات التي تزيد قيمتها على <span className="num">{free}</span></>}.</p>
          <p>تصلك رسالة بالبريد الإلكتروني عندما يخرج طلبك مع المندوب.</p>
        </>
      ),
    },
    returns: {
      title: 'الاستبدال والاسترجاع',
      body: (
        <>
          <p>إذا وصلك كتاب تالف أو غير الكتاب الذي طلبته، تواصل معنا خلال ٧ أيام من الاستلام وسنستبدله أو نعيد المبلغ.</p>
          <p>يُعاد المبلغ إلى وسيلة الدفع نفسها التي استخدمتها عند الطلب.</p>
          <p>يمكنك إلغاء الطلب من حسابك قبل إتمام الدفع، أو بالتواصل معنا قبل شحنه.</p>
        </>
      ),
    },
    terms: {
      title: 'الشروط والأحكام',
      body: (
        <>
          <p>الأسعار المعروضة بالدينار الكويتي وتشمل جميع الرسوم عدا التوصيل.</p>
          <p>يُعد الطلب مؤكداً بعد نجاح عملية الدفع الإلكتروني. نحتفظ بالحق في إلغاء الطلب وإعادة المبلغ كاملاً إذا تعذر توفير الكتاب.</p>
          <p>الدفع يتم عبر بوابة UPayments الآمنة، ولا نحتفظ ببيانات بطاقتك.</p>
        </>
      ),
    },
    privacy: {
      title: 'سياسة الخصوصية',
      body: (
        <>
          <p>نستخدم اسمك وبريدك ورقم جوالك وعنوانك فقط لتوصيل طلباتك والتواصل معك بشأنها.</p>
          <p>لا نبيع بياناتك ولا نشاركها مع أي طرف ثالث سوى شركة التوصيل وبوابة الدفع بالقدر اللازم لإتمام طلبك.</p>
          <p>يمكنك طلب حذف حسابك وبياناتك في أي وقت عبر صفحة تواصل معنا.</p>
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
