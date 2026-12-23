// Measure: body weight, body measurements and progress photos in one place.
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { t } from '../lib/i18n.js'
import BodyWeightCard from '../components/BodyWeightCard.jsx'
import { MeasurementsCard, homeMeasurements } from '../components/MeasurementsCard.jsx'
import { Row, Section } from '../components/ui.jsx'

export default function Measure() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  return <div className="narrow measure">
    <div className="hdr"><div><h1>{t('Measure')}</h1></div></div>
    <BodyWeightCard S={S} />
    <MeasurementsCard S={S} />
    <Section tour="measure-links">
      {/* The card above opens the same screen once there is a reading to show. */}
      {!homeMeasurements(S).length && <Row icon="ruler" title={t('Body measurements')} accessory="chevron" onClick={() => nav('/measurements')} />}
      <Row icon="camera" title={t('Progress photos')} accessory="chevron" onClick={() => nav('/progress-photos')} />
    </Section>
  </div>
}
