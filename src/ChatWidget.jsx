import { useEffect, useRef, useState } from 'react'
import axios from 'axios'

const SALUDO =
  'Hola, soy el asistente virtual del estudio (una IA). Puedo resolver dudas sobre promociones y cuidados, y dejar tu solicitud de cotización lista para el tatuador. Ojo: el precio final y las fechas los confirma él. ¿En qué te ayudo?'

const obtenerSessionId = () => {
  try {
    let id = sessionStorage.getItem('chat_session_id')
    if (!id) {
      id = crypto.randomUUID()
      sessionStorage.setItem('chat_session_id', id)
    }
    return id
  } catch {
    return crypto.randomUUID()
  }
}

export default function ChatWidget() {
  const [abierto, setAbierto] = useState(false)
  const [mensajes, setMensajes] = useState([{ rol: 'assistant', texto: SALUDO }])
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [enviada, setEnviada] = useState(false)
  const sessionId = useRef(obtenerSessionId())
  const fin = useRef(null)

  useEffect(() => {
    fin.current?.scrollIntoView({ behavior: 'smooth' })
  }, [mensajes, enviando, abierto])

  const enviar = async (e) => {
    e?.preventDefault()
    const msg = texto.trim()
    if (!msg || enviando) return
    setError('')
    // El historial que ve el modelo excluye el saludo inicial (lo escribe el widget, no el modelo).
    const historial = mensajes.slice(1).map(({ rol, texto }) => ({ rol, texto }))
    setMensajes((m) => [...m, { rol: 'user', texto: msg }])
    setTexto('')
    setEnviando(true)
    try {
      const res = await axios.post('/chatbot/mensaje', {
        session_id: sessionId.current,
        mensaje: msg,
        historial,
      })
      setMensajes((m) => [...m, { rol: 'assistant', texto: res.data.respuesta }])
      if (res.data.cotizacion_creada) setEnviada(true)
    } catch (err) {
      const status = err.response?.status
      setError(
        status === 429
          ? 'Llegaste al límite de mensajes por ahora. Intenta de nuevo en un momento.'
          : 'El asistente no está disponible en este momento. Puedes usar el formulario de cotización.'
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3">
      {abierto && (
        <section
          aria-label="Asistente virtual"
          className="w-[calc(100vw-2rem)] sm:w-96 h-[32rem] max-h-[80vh] bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          <header className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
            <div>
              <p className="text-sm font-black text-zinc-100">Asistente del estudio</p>
              <p className="text-[10px] uppercase tracking-widest text-emerald-400 font-bold">
                IA · el tatuador confirma precio y fecha
              </p>
            </div>
            <button
              onClick={() => setAbierto(false)}
              aria-label="Cerrar chat"
              className="text-zinc-400 hover:text-zinc-100 text-xl leading-none px-2"
            >
              ×
            </button>
          </header>

          <div className="flex-1 overflow-y-auto p-4 space-y-3" aria-live="polite">
            {mensajes.map((m, i) => (
              <div key={i} className={`flex ${m.rol === 'user' ? 'justify-end' : 'justify-start'}`}>
                <p
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${
                    m.rol === 'user'
                      ? 'bg-emerald-500 text-zinc-950 font-medium'
                      : 'bg-zinc-800 text-zinc-100'
                  }`}
                >
                  {m.texto}
                </p>
              </div>
            ))}
            {enviando && (
              <p className="text-xs text-zinc-500" role="status">
                Escribiendo…
              </p>
            )}
            {enviada && (
              <p className="text-xs text-emerald-400 font-bold" role="status">
                ✓ Tu solicitud quedó registrada. El tatuador te contactará.
              </p>
            )}
            {error && (
              <p className="text-xs text-red-400" role="alert">
                {error}
              </p>
            )}
            <div ref={fin} />
          </div>

          <form onSubmit={enviar} className="p-3 border-t border-zinc-800 flex gap-2">
            <input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              maxLength={800}
              placeholder="Escribe tu mensaje…"
              aria-label="Mensaje"
              className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={enviando || !texto.trim()}
              className="bg-emerald-500 text-zinc-950 font-black text-sm rounded-xl px-4 disabled:opacity-40"
            >
              Enviar
            </button>
          </form>
        </section>
      )}

      <button
        onClick={() => setAbierto((a) => !a)}
        aria-label={abierto ? 'Cerrar asistente virtual' : 'Abrir asistente virtual'}
        className="h-14 w-14 rounded-full bg-emerald-500 text-zinc-950 text-2xl shadow-xl hover:scale-105 transition-transform"
      >
        {abierto ? '×' : '💬'}
      </button>
    </div>
  )
}
