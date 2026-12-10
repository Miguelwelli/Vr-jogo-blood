import { ImageResponse } from 'next/og'
import { SITE_HOST } from '@/lib/site'

export const alt = 'Sessão — cinema sem fim'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#07080A',
          padding: '72px 80px',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(900px 520px at 85% 0%, rgba(233,148,44,0.22), transparent 65%), radial-gradient(700px 500px at 0% 100%, rgba(96,130,180,0.14), transparent 60%)',
          }}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 999,
              border: '2px solid rgba(244,241,234,0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div style={{ width: 12, height: 12, borderRadius: 999, background: '#EFA945' }} />
          </div>
          <div
            style={{
              color: '#F4F1EA',
              fontSize: 24,
              letterSpacing: 12,
              textTransform: 'uppercase',
            }}
          >
            Sessão
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 48, height: 2, background: '#EFA945' }} />
            <div
              style={{
                color: 'rgba(242,193,103,0.95)',
                fontSize: 18,
                letterSpacing: 6,
                textTransform: 'uppercase',
              }}
            >
              addons do stremio
            </div>
          </div>
          <div
            style={{
              color: '#F4F1EA',
              fontSize: 86,
              lineHeight: 1.02,
              letterSpacing: -3,
              maxWidth: 900,
            }}
          >
            Cinema sem fim, direto dos seus addons.
          </div>
          <div style={{ color: '#B6B1A9', fontSize: 26 }}>
            Catálogos, perfis e descoberta em uma interface feita para assistir.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            color: '#7C7872',
            fontSize: 20,
            borderTop: '1px solid rgba(255,255,255,0.08)',
            paddingTop: 24,
          }}
        >
          <span>{SITE_HOST}</span>
          <span>Perfis · Busca · Minha lista · Addons</span>
        </div>
      </div>
    ),
    size,
  )
}
