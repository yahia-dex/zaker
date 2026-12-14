import LiveHeader from '../components/LiveHeader'

export default function About() {
  return (
    <div className="scr">
      <LiveHeader title="عن المنصة" back="/me" />
      <div className="lead">
        ذاكر بنك أسئلة الثانوية العامة الحقيقية، مرتّبة بالمادة وبالدرس، عشان تذاكر من اللي بييجي فعلاً في الامتحان.
      </div>
      <div className="dev">
        <img src="/logo/yahia.webp" width="88" height="88" alt="يحيى رضا" loading="lazy" decoding="async" />
        <div>
          <small>عن المطور</small>
          <b>يحيى رضا</b>
          <span>المؤسس</span>
        </div>
      </div>
      <div className="cpr"><span className="cprk">© 2026</span> <span className="sig">يحيى رضا</span><span className="cprk"> · جميع الحقوق محفوظة</span></div>
    </div>
  )
}
