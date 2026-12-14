import { Link } from 'react-router-dom'

export default function About() {
  return (
    <div className="leading-[1.9]">
      <h1 className="text-[26px]">عن ذاكر</h1>
      <p className="mt-3 text-[15px]">
        ذاكر منصة مجانية لطلاب الثانوية العامة في مصر: أسئلة امتحانات حقيقية من 2014 لـ 2026 (من غير 2020 و2021)، مرتبة
        بالمادة والدرس، مع الإجابة الصحيحة والشرح.
      </p>
      <p className="mt-3 text-[15px]">
        أي إجابة مش من مفتاح الوزارة بتتوسم إنها من الذكاء الاصطناعي. التصحيح المقالي تقريبي وغير رسمي.
      </p>
      <p className="mt-6 text-[12.5px] text-soft">
        النسخة دي مكتوبة بـ React وTailwind وFramer Motion، وبتقرأ من نفس قاعدة الأسئلة بتاعة الموقع.
      </p>
      <Link to="/" className="mt-6 inline-flex min-h-[46px] items-center rounded-2xl bg-nile px-5 font-bold text-white">
        ارجع للرئيسية
      </Link>
    </div>
  )
}
