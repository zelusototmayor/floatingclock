"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Play, Pause, RotateCcw, Settings, Download } from "lucide-react"

export default function PomodoroTimer() {
  const [timeLeft, setTimeLeft] = useState(25 * 60) // 25 minutes in seconds
  const [isActive, setIsActive] = useState(false)
  const [isBreak, setIsBreak] = useState(false)
  const [sessions, setSessions] = useState(0)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (isActive && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((time) => time - 1)
      }, 1000)
    } else if (timeLeft === 0) {
      // Timer finished
      setIsActive(false)
      if (!isBreak) {
        setSessions((prev) => prev + 1)
        setTimeLeft(5 * 60) // 5 minute break
        setIsBreak(true)
      } else {
        setTimeLeft(25 * 60) // Back to 25 minute work session
        setIsBreak(false)
      }
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isActive, timeLeft, isBreak])

  const toggleTimer = () => {
    setIsActive(!isActive)
  }

  const resetTimer = () => {
    setIsActive(false)
    setTimeLeft(isBreak ? 5 * 60 : 25 * 60)
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const progress = isBreak ? ((5 * 60 - timeLeft) / (5 * 60)) * 100 : ((25 * 60 - timeLeft) / (25 * 60)) * 100

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header with Always on Top and Download buttons */}
      <header className="flex justify-between items-center p-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
            <div className="w-4 h-4 bg-primary-foreground rounded-full" />
          </div>
          <span className="font-semibold text-foreground">Focus Timer</span>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="default" size="sm" className="gap-2 bg-primary hover:bg-primary/90">
            <Download className="w-4 h-4" />
            Download macOS App - Always on Top
          </Button>
        </div>
      </header>

      {/* Main Timer Section */}
      <main className="flex-1 flex items-center justify-center p-8">
        <div className="text-center max-w-md w-full">
          {/* Timer Display */}
          <Card className="p-8 mb-8 relative overflow-hidden">
            <div className="absolute inset-4">
              <div className="w-full h-full border-2 border-border rounded-2xl relative">
                {/* Progress border overlay */}
                <div
                  className="absolute inset-0 rounded-2xl border-2 border-primary transition-all duration-1000 ease-out"
                  style={{
                    clipPath: `polygon(0 0, ${progress}% 0, ${progress}% 100%, 0 100%)`,
                  }}
                />
              </div>
            </div>

            {/* Timer Content */}
            <div className="relative z-10">
              <div className="text-6xl font-mono font-bold text-foreground mb-4">{formatTime(timeLeft)}</div>
              <div className="text-lg text-muted-foreground mb-6">{isBreak ? "Break Time" : "Focus Time"}</div>

              {/* Control Buttons */}
              <div className="flex justify-center gap-4">
                <Button onClick={toggleTimer} size="lg" className="w-16 h-16 rounded-full">
                  {isActive ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
                </Button>
                <Button
                  onClick={resetTimer}
                  variant="outline"
                  size="lg"
                  className="w-16 h-16 rounded-full bg-transparent"
                >
                  <RotateCcw className="w-6 h-6" />
                </Button>
              </div>
            </div>
          </Card>

          {/* Session Counter */}
          <div className="flex justify-center items-center gap-6 mb-8">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">{sessions}</div>
              <div className="text-sm text-muted-foreground">Sessions</div>
            </div>
            <div className="w-px h-8 bg-border" />
            <div className="text-center">
              <div className="text-2xl font-bold text-accent">
                {Math.floor((sessions * 25) / 60)}h {(sessions * 25) % 60}m
              </div>
              <div className="text-sm text-muted-foreground">Focus Time</div>
            </div>
          </div>

          {/* Quick Settings */}
          <Button variant="ghost" className="gap-2 text-muted-foreground hover:text-foreground">
            <Settings className="w-4 h-4" />
            Customize Timer
          </Button>
        </div>
      </main>
    </div>
  )
}
