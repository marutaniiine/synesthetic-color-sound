import { useState, useRef, useEffect } from 'react'
import './App.css'

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isListening, setIsListening] = useState(false)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const dataArrayRef = useRef<Uint8Array | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const startListening = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const analyser = audioContext.createAnalyser()
      analyser.fftSize = 256
      const source = audioContext.createMediaStreamSource(stream)
      source.connect(analyser)
      analyserRef.current = analyser
      dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount)
      setIsListening(true)
      visualize()
    } catch (err) {
      alert('マイクへのアクセスが許可されていません')
    }
  }

  const stopListening = () => {
    setIsListening(false)
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
    }
  }

  const visualize = () => {
    const canvas = canvasRef.current
    if (!canvas || !analyserRef.current || !dataArrayRef.current) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    analyserRef.current.getByteFrequencyData(dataArrayRef.current as any)
    const data = dataArrayRef.current

    // 背景をフェード
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // 周波数バーの描画
    const barWidth = canvas.width / data.length
    let x = 0

    for (let i = 0; i < data.length; i++) {
      const barHeight = (data[i] / 255) * canvas.height

      // 周波数を色に変換（HSL）
      const hue = (i / data.length) * 360
      const saturation = 100
      const lightness = 50 - (barHeight / canvas.height) * 30

      ctx.fillStyle = `hsl(${hue}, ${saturation}%, ${lightness}%)`
      ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight)

      x += barWidth
    }

    // 中央に周波数の平均値を円で表示
    const average = data.reduce((a, b) => a + b) / data.length
    const avgHue = (average / 255) * 360
    ctx.fillStyle = `hsl(${avgHue}, 100%, 50%)`
    ctx.beginPath()
    ctx.arc(canvas.width / 2, canvas.height / 2, (average / 255) * 100, 0, Math.PI * 2)
    ctx.fill()

    animationFrameRef.current = requestAnimationFrame(visualize)
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (canvas) {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }

    const handleResize = () => {
      if (canvas) {
        canvas.width = window.innerWidth
        canvas.height = window.innerHeight
      }
    }

    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [])

  return (
    <div className="app">
      <canvas ref={canvasRef} className="canvas" />
      <div className="controls">
        <button
          onClick={isListening ? stopListening : startListening}
          className={`btn ${isListening ? 'listening' : ''}`}
        >
          {isListening ? 'リッスン中...' : 'マイクを開始'}
        </button>
      </div>
      <div className="info">
        <h1>Synesthetic Color Sound</h1>
        <p>音をリアルタイムで色彩化します</p>
      </div>
    </div>
  )
}

export default App
