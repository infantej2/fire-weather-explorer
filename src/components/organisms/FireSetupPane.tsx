import { FUEL_TYPES, type FuelType } from '../../engine/index.ts'
import { dayLabel, useT } from '../../i18n/index.ts'
import { useAppStore } from '../../store/app.ts'
import { effective, isLabCustom, type LabOverrideKey } from '../../store/lab.ts'
import { setElapsed, toggleGrow, useLabHost } from '../lab.ts'
import { RangeControl } from '../molecules/RangeControl.tsx'

/** Fire lab's Fire setup tab: fuel and slope, the weather at the fire, and time (legacy `labels`). */
export function FireSetupPane() {
  const t = useT()
  const h = useLabHost()
  const { growing, setLab, setOverride, clearOverrides } = useAppStore()
  const { lab, ovr } = h
  const from = t.lab.srcFrom(dayLabel(t, h.year, h.sel))
  const src = (k: LabOverrideKey, id: string) => ({
    id,
    text: ovr[k] !== null ? t.lab.srcCustom : from,
    custom: ovr[k] !== null,
  })
  const ws = effective(h, 'ws')
  const ffmc = effective(h, 'ffmc')
  const bui = effective(h, 'bui')
  return (
    <>
      <div className="sec">
        <h2>{t.lab.setup.where}</h2>
        <div className="ctl">
          <label htmlFor="fuel">{t.lab.setup.fuel}</label>
          <select
            id="fuel"
            value={lab.fuel}
            onChange={(e) => setLab({ fuel: e.currentTarget.value as FuelType })}
          >
            {FUEL_TYPES.map((f) => (
              <option key={f} value={f}>
                {t.lab.fuels[f]}
              </option>
            ))}
          </select>
        </div>
        <RangeControl
          id="pc"
          wrapId="pcWrap"
          hidden={!(lab.fuel === 'M1' || lab.fuel === 'M2')}
          label={t.lab.setup.pc}
          output={t.lab.percent(lab.pc)}
          min={0}
          max={100}
          step={5}
          value={lab.pc}
          onInput={(pc) => setLab({ pc })}
        />
        <RangeControl
          id="cur"
          wrapId="curWrap"
          hidden={!(lab.fuel === 'O1a' || lab.fuel === 'O1b')}
          label={t.lab.setup.cur}
          output={t.lab.percent(lab.cur)}
          min={0}
          max={100}
          step={5}
          value={lab.cur}
          onInput={(cur) => setLab({ cur })}
        />
        <RangeControl
          id="ps"
          label={t.lab.setup.ps}
          output={t.lab.percent(lab.ps)}
          min={0}
          max={60}
          step={1}
          value={lab.ps}
          onInput={(ps) => setLab({ ps })}
        />
      </div>
      <div className="sec">
        <h2>{t.lab.setup.weather}</h2>
        <p className="help">{t.lab.setup.weatherHelp}</p>
        <RangeControl
          id="lws"
          label={t.lab.setup.ws}
          output={t.lab.windSpeed(ws)}
          src={src('ws', 'srcWs')}
          min={0}
          max={60}
          step={1}
          value={ws}
          onInput={(v) => setOverride('ws', v)}
        />
        <RangeControl
          id="wd"
          label={t.lab.setup.wd}
          output={t.lab.windDir(lab.wd)}
          min={-180}
          max={180}
          step={15}
          value={lab.wd}
          onInput={(wd) => setLab({ wd })}
        />
        <RangeControl
          id="lffmc"
          label={t.lab.setup.ffmc}
          output={t.num.f1(ffmc)}
          src={src('ffmc', 'srcFfmc')}
          min={60}
          max={99}
          step={0.5}
          value={ffmc}
          onInput={(v) => setOverride('ffmc', v)}
        />
        <RangeControl
          id="lbui"
          label={t.lab.setup.bui}
          output={t.num.f1(bui)}
          src={src('bui', 'srcBui')}
          min={0}
          max={200}
          step={1}
          value={bui}
          onInput={(v) => setOverride('bui', v)}
        />
        <button className="btn sm" id="useDay" disabled={!isLabCustom(h)} onClick={clearOverrides}>
          {t.lab.setup.useDay}
        </button>
      </div>
      <div className="sec">
        <h2>{t.lab.setup.time}</h2>
        <RangeControl
          id="et"
          label={t.lab.setup.et}
          output={t.lab.minutes(lab.et)}
          min={1}
          max={120}
          step={1}
          value={lab.et}
          onInput={setElapsed}
        />
        <div className="row">
          <button className="btn sm hot" id="grow" onClick={toggleGrow}>
            {growing ? t.lab.pause : t.lab.grow}
          </button>
        </div>
      </div>
      <div className="sec">
        <p className="help">{t.lab.setup.help}</p>
      </div>
    </>
  )
}
