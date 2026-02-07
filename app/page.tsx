'use client'

import { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { copyToClipboard } from '@/lib/clipboard'
import { Loader2, X, RefreshCw, Check, ExternalLink, Download, Copy, Edit, Eye, Play, Pause, ChevronRight, Calendar, Hash } from 'lucide-react'

// ============================================================================
// ALERT: Using aiAgent.ts for all AI/chat integrations
// ============================================================================

// TypeScript Interfaces from REAL Agent Responses
interface TechDiscovery {
  name: string
  category: string
  description: string
  key_features: string[]
  release_date: string
  popularity_indicators: string
}

interface SystemRequirements {
  hardware: string[]
  software: string[]
  other: string[]
}

interface PerformanceMetrics {
  speed: string
  resource_usage: string
  reliability: string
}

interface TestResults {
  successes: string[]
  failures: string[]
  edge_cases: string[]
}

interface UserExperience {
  ease_of_use: string
  learning_curve: string
  documentation_quality: string
}

interface TestDocumentation {
  system_requirements: SystemRequirements
  installation_steps: string[]
  configuration: string[]
  performance_metrics: PerformanceMetrics
  test_results: TestResults
  issues_bugs: string[]
  user_experience: UserExperience
  recommendations: string[]
  summary: string
}

interface ResourceLink {
  title: string
  url: string
  description?: string
  stars?: string
}

interface LinksByCategory {
  official_documentation: ResourceLink[]
  github_repositories: ResourceLink[]
  tutorials_guides: ResourceLink[]
  video_content: ResourceLink[]
  community_resources: Array<{
    platform: string
    title: string
    url: string
    description: string
  }>
  related_tools: ResourceLink[]
  news_updates: ResourceLink[]
}

interface ResearchResult {
  research_topic: string
  research_date: string
  tech_discoveries: {
    summary: string
    findings: {
      discoveries: TechDiscovery[]
      trends: string[]
      search_summary: string
    }
  }
  test_documentation: {
    summary: string
    documentation: TestDocumentation
  }
  resource_links: {
    summary: string
    links: LinksByCategory
  }
  comprehensive_summary: string
  content_recommendations: {
    video_structure: string[]
    key_talking_points: string[]
    demo_suggestions: string[]
  }
  next_steps: string[]
}

interface DescriptionOutput {
  video_title_suggestion: string
  description_text: string
  description_sections: {
    introduction: string
    timestamps: string[]
    about: string
    links: {
      official_docs: string[]
      github: string[]
      tutorials: string[]
      community: string[]
    }
    system_requirements: string
    credits: string
    hashtags: string[]
    footer: string
  }
  character_count: number
  seo_keywords: string[]
}

interface ResearchSession {
  id: string
  topic: string
  testNotes: string
  status: 'pending' | 'in-progress' | 'completed' | 'error'
  createdAt: Date
  result?: ResearchResult
  description?: DescriptionOutput
}

type Screen = 'dashboard' | 'progress' | 'review' | 'description'
type ProgressStage = 'discovery' | 'testing' | 'links' | 'complete'

export default function Home() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('dashboard')
  const [formData, setFormData] = useState({ topic: '', testNotes: '' })
  const [sessions, setSessions] = useState<ResearchSession[]>([])
  const [activeSession, setActiveSession] = useState<ResearchSession | null>(null)
  const [loading, setLoading] = useState(false)
  const [progressStage, setProgressStage] = useState<ProgressStage>('discovery')
  const [liveFeed, setLiveFeed] = useState<string[]>([])
  const [editMode, setEditMode] = useState(false)
  const [editedDescription, setEditedDescription] = useState('')

  // Agent IDs
  const RESEARCH_COORDINATOR_ID = '6987106995ac4b14be0039e5'
  const DESCRIPTION_GENERATOR_ID = '69871095fab98c022744c8bf'

  // Start Research
  const handleStartResearch = async () => {
    if (!formData.topic.trim()) return

    const newSession: ResearchSession = {
      id: Date.now().toString(),
      topic: formData.topic,
      testNotes: formData.testNotes,
      status: 'in-progress',
      createdAt: new Date(),
    }

    setSessions(prev => [newSession, ...prev])
    setActiveSession(newSession)
    setCurrentScreen('progress')
    setProgressStage('discovery')
    setLiveFeed([])
    setLoading(true)

    try {
      // Call Research Coordinator (Manager Agent)
      setLiveFeed(prev => [...prev, 'Initiating research coordinator...'])
      setProgressStage('discovery')

      const message = `Research the latest ${formData.topic}. Test notes: ${formData.testNotes || 'Not provided'}`
      const result = await callAIAgent(message, RESEARCH_COORDINATOR_ID)

      if (result.success && result.response.status === 'success') {
        setLiveFeed(prev => [...prev, 'Tech discovery complete'])
        setProgressStage('testing')
        setLiveFeed(prev => [...prev, 'Test documentation complete'])
        setProgressStage('links')
        setLiveFeed(prev => [...prev, 'Resource links aggregated'])
        setProgressStage('complete')
        setLiveFeed(prev => [...prev, 'Research complete!'])

        const updatedSession = {
          ...newSession,
          status: 'completed' as const,
          result: result.response.result as ResearchResult,
        }

        setSessions(prev => prev.map(s => s.id === newSession.id ? updatedSession : s))
        setActiveSession(updatedSession)

        setTimeout(() => {
          setCurrentScreen('review')
        }, 1000)
      } else {
        throw new Error('Research failed')
      }
    } catch (error) {
      setLiveFeed(prev => [...prev, `Error: ${error instanceof Error ? error.message : 'Unknown error'}`])
      setSessions(prev => prev.map(s => s.id === newSession.id ? { ...s, status: 'error' as const } : s))
    } finally {
      setLoading(false)
    }
  }

  // Generate Description
  const handleGenerateDescription = async () => {
    if (!activeSession?.result) return

    setLoading(true)
    try {
      const discoveries = activeSession.result.tech_discoveries.findings.discoveries
        .map(d => `${d.name} (${d.category})`)
        .join(', ')

      const message = `Generate a YouTube video description for a video about ${activeSession.topic}. Include sections for: discovered tools (${discoveries}), documentation links, GitHub repos, timestamps placeholders, and credits.`

      const result = await callAIAgent(message, DESCRIPTION_GENERATOR_ID)

      if (result.success && result.response.status === 'success') {
        const description = result.response.result as DescriptionOutput
        const updatedSession = {
          ...activeSession,
          description,
        }
        setSessions(prev => prev.map(s => s.id === activeSession.id ? updatedSession : s))
        setActiveSession(updatedSession)
        setEditedDescription(description.description_text)
        setCurrentScreen('description')
      }
    } catch (error) {
      console.error('Description generation failed:', error)
    } finally {
      setLoading(false)
    }
  }

  // Copy/Download handlers
  const handleCopyDescription = () => {
    const text = editMode ? editedDescription : (activeSession?.description?.description_text || '')
    copyToClipboard(text)
  }

  const handleDownload = (format: 'txt' | 'md') => {
    const text = editMode ? editedDescription : (activeSession?.description?.description_text || '')
    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${activeSession?.topic.replace(/\s+/g, '-')}.${format}`
    a.click()
    URL.revokeObjectURL(url)
  }

  // Dashboard Screen
  const DashboardScreen = () => (
    <div className="grid grid-cols-2 gap-6 h-full">
      {/* Research Input */}
      <div className="space-y-6">
        <Card style={{ borderRadius: '0rem' }} className="bg-[hsl(70,10%,16%)] border-[hsl(70,10%,25%)]">
          <CardHeader>
            <CardTitle className="text-[hsl(52,100%,62%)] font-mono text-xl">NEW RESEARCH</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-[hsl(60,30%,96%)] text-sm font-mono mb-2 block">Research Topic</label>
              <Input
                placeholder="e.g., Discord bots for 2024"
                value={formData.topic}
                onChange={(e) => setFormData(prev => ({ ...prev, topic: e.target.value }))}
                className="bg-[hsl(70,10%,12%)] border-[hsl(70,10%,30%)] text-[hsl(60,30%,96%)] font-mono"
                style={{ borderRadius: '0rem' }}
              />
            </div>
            <div>
              <label className="text-[hsl(60,30%,96%)] text-sm font-mono mb-2 block">Test Notes (Optional)</label>
              <Textarea
                placeholder="System specs, environment details..."
                value={formData.testNotes}
                onChange={(e) => setFormData(prev => ({ ...prev, testNotes: e.target.value }))}
                className="bg-[hsl(70,10%,12%)] border-[hsl(70,10%,30%)] text-[hsl(60,30%,96%)] font-mono min-h-[120px]"
                style={{ borderRadius: '0rem' }}
              />
            </div>
            <Button
              onClick={handleStartResearch}
              disabled={!formData.topic.trim() || loading}
              className="w-full bg-[hsl(52,100%,62%)] hover:bg-[hsl(52,100%,50%)] text-[hsl(70,10%,12%)] font-mono font-bold"
              style={{ borderRadius: '0rem' }}
            >
              {loading ? <Loader2 className="animate-spin mr-2" /> : <Play className="mr-2" />}
              START RESEARCH
            </Button>
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <Card style={{ borderRadius: '0rem' }} className="bg-[hsl(70,10%,16%)] border-[hsl(70,10%,25%)]">
          <CardHeader>
            <CardTitle className="text-[hsl(80,80%,50%)] font-mono text-sm">QUICK STATS</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between font-mono text-sm">
                <span className="text-[hsl(60,30%,70%)]">Total Sessions:</span>
                <span className="text-[hsl(52,100%,62%)]">{sessions.length}</span>
              </div>
              <div className="flex flex-wrap gap-2 mt-4">
                {sessions.slice(0, 5).map(s => (
                  <div
                    key={s.id}
                    className="px-2 py-1 bg-[hsl(70,10%,25%)] text-[hsl(60,30%,96%)] text-xs font-mono"
                    style={{ borderRadius: '0rem' }}
                  >
                    {s.topic.slice(0, 20)}...
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Session History */}
      <Card style={{ borderRadius: '0rem' }} className="bg-[hsl(70,10%,16%)] border-[hsl(70,10%,25%)]">
        <CardHeader>
          <CardTitle className="text-[hsl(52,100%,62%)] font-mono text-xl">SESSION HISTORY</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {sessions.length === 0 ? (
              <p className="text-[hsl(60,30%,70%)] font-mono text-sm">No sessions yet</p>
            ) : (
              sessions.map(session => (
                <div
                  key={session.id}
                  className="p-4 bg-[hsl(70,10%,20%)] border border-[hsl(70,10%,30%)] hover:border-[hsl(52,100%,62%)] cursor-pointer transition-colors"
                  style={{ borderRadius: '0rem' }}
                  onClick={() => {
                    setActiveSession(session)
                    if (session.description) setCurrentScreen('description')
                    else if (session.result) setCurrentScreen('review')
                  }}
                >
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-[hsl(60,30%,96%)] font-mono font-bold">{session.topic}</h3>
                    <span className={`px-2 py-1 text-xs font-mono ${
                      session.status === 'completed' ? 'bg-[hsl(80,80%,50%)] text-[hsl(70,10%,12%)]' :
                      session.status === 'in-progress' ? 'bg-[hsl(52,100%,62%)] text-[hsl(70,10%,12%)]' :
                      session.status === 'error' ? 'bg-red-500 text-white' :
                      'bg-[hsl(70,10%,30%)] text-[hsl(60,30%,96%)]'
                    }`} style={{ borderRadius: '0rem' }}>
                      {session.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[hsl(60,30%,70%)] font-mono">
                    <Calendar className="w-3 h-3" />
                    {session.createdAt.toLocaleDateString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )

  // Progress Screen
  const ProgressScreen = () => (
    <div className="max-w-4xl mx-auto space-y-6">
      <Card style={{ borderRadius: '0rem' }} className="bg-[hsl(70,10%,16%)] border-[hsl(70,10%,25%)]">
        <CardHeader>
          <CardTitle className="text-[hsl(52,100%,62%)] font-mono text-xl">RESEARCH IN PROGRESS</CardTitle>
          <p className="text-[hsl(60,30%,70%)] font-mono text-sm mt-2">{activeSession?.topic}</p>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Progress Timeline */}
          <div className="flex items-center justify-between">
            {(['discovery', 'testing', 'links', 'complete'] as ProgressStage[]).map((stage, idx) => (
              <div key={stage} className="flex items-center flex-1">
                <div className="flex flex-col items-center flex-1">
                  <div className={`w-12 h-12 flex items-center justify-center border-2 ${
                    progressStage === stage ? 'border-[hsl(52,100%,62%)] bg-[hsl(52,100%,62%)] text-[hsl(70,10%,12%)]' :
                    ['discovery', 'testing', 'links'].indexOf(progressStage) > idx ? 'border-[hsl(80,80%,50%)] bg-[hsl(80,80%,50%)] text-[hsl(70,10%,12%)]' :
                    'border-[hsl(70,10%,30%)] bg-[hsl(70,10%,20%)] text-[hsl(60,30%,70%)]'
                  }`} style={{ borderRadius: '0rem' }}>
                    {['discovery', 'testing', 'links'].indexOf(progressStage) > idx ? (
                      <Check className="w-6 h-6" />
                    ) : (
                      <span className="font-mono font-bold">{idx + 1}</span>
                    )}
                  </div>
                  <span className="text-xs font-mono mt-2 text-[hsl(60,30%,96%)]">
                    {stage.toUpperCase()}
                  </span>
                </div>
                {idx < 3 && (
                  <div className={`h-0.5 flex-1 ${
                    ['discovery', 'testing', 'links'].indexOf(progressStage) > idx ? 'bg-[hsl(80,80%,50%)]' : 'bg-[hsl(70,10%,30%)]'
                  }`} />
                )}
              </div>
            ))}
          </div>

          {/* Live Feed */}
          <div className="bg-[hsl(70,10%,12%)] border border-[hsl(70,10%,30%)] p-4" style={{ borderRadius: '0rem' }}>
            <h3 className="text-[hsl(80,80%,50%)] font-mono font-bold mb-3">LIVE FEED</h3>
            <div className="space-y-2 max-h-[200px] overflow-y-auto font-mono text-sm">
              {liveFeed.map((msg, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <ChevronRight className="w-4 h-4 text-[hsl(52,100%,62%)] mt-0.5 flex-shrink-0" />
                  <span className="text-[hsl(60,30%,96%)]">{msg}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Controls */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setCurrentScreen('dashboard')
                setLoading(false)
              }}
              className="border-[hsl(70,10%,30%)] text-[hsl(60,30%,96%)] hover:bg-[hsl(70,10%,20%)] font-mono"
              style={{ borderRadius: '0rem' }}
            >
              <X className="mr-2" />
              CANCEL
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )

  // Review Screen
  const ReviewScreen = () => {
    if (!activeSession?.result) return null

    const { tech_discoveries, test_documentation, resource_links } = activeSession.result

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-mono font-bold text-[hsl(52,100%,62%)]">RESEARCH REVIEW</h1>
          <Button
            onClick={() => setCurrentScreen('dashboard')}
            variant="outline"
            className="border-[hsl(70,10%,30%)] text-[hsl(60,30%,96%)] hover:bg-[hsl(70,10%,20%)] font-mono"
            style={{ borderRadius: '0rem' }}
          >
            <X className="mr-2" />
            CLOSE
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {/* Tech Discoveries */}
          <Card style={{ borderRadius: '0rem' }} className="bg-[hsl(70,10%,16%)] border-[hsl(70,10%,25%)]">
            <CardHeader>
              <CardTitle className="text-[hsl(52,100%,62%)] font-mono text-sm">TECH DISCOVERIES</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 max-h-[500px] overflow-y-auto">
              {tech_discoveries.findings.discoveries.map((disc, idx) => (
                <div key={idx} className="p-3 bg-[hsl(70,10%,20%)] border border-[hsl(70,10%,30%)]" style={{ borderRadius: '0rem' }}>
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="text-[hsl(60,30%,96%)] font-mono font-bold text-sm">{disc.name}</h3>
                    <span className="px-2 py-0.5 bg-[hsl(80,80%,50%)] text-[hsl(70,10%,12%)] text-xs font-mono" style={{ borderRadius: '0rem' }}>
                      {disc.category}
                    </span>
                  </div>
                  <p className="text-[hsl(60,30%,70%)] text-xs font-mono mb-2">{disc.description}</p>
                  <div className="text-xs text-[hsl(60,30%,60%)] font-mono">
                    Released: {disc.release_date}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Test Documentation */}
          <Card style={{ borderRadius: '0rem' }} className="bg-[hsl(70,10%,16%)] border-[hsl(70,10%,25%)]">
            <CardHeader>
              <CardTitle className="text-[hsl(52,100%,62%)] font-mono text-sm">TEST SUMMARY</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 max-h-[500px] overflow-y-auto">
              <div>
                <h4 className="text-[hsl(80,80%,50%)] font-mono text-xs mb-2">SUMMARY</h4>
                <p className="text-[hsl(60,30%,96%)] text-xs font-mono">{test_documentation.summary}</p>
              </div>
              <div>
                <h4 className="text-[hsl(80,80%,50%)] font-mono text-xs mb-2">PERFORMANCE</h4>
                <div className="space-y-2 text-xs font-mono">
                  <div>
                    <span className="text-[hsl(60,30%,70%)]">Speed:</span>
                    <p className="text-[hsl(60,30%,96%)]">{test_documentation.documentation.performance_metrics.speed}</p>
                  </div>
                  <div>
                    <span className="text-[hsl(60,30%,70%)]">Reliability:</span>
                    <p className="text-[hsl(60,30%,96%)]">{test_documentation.documentation.performance_metrics.reliability}</p>
                  </div>
                </div>
              </div>
              <div>
                <h4 className="text-[hsl(80,80%,50%)] font-mono text-xs mb-2">RECOMMENDATIONS</h4>
                <ul className="space-y-1">
                  {test_documentation.documentation.recommendations.slice(0, 3).map((rec, idx) => (
                    <li key={idx} className="text-[hsl(60,30%,96%)] text-xs font-mono flex items-start gap-2">
                      <ChevronRight className="w-3 h-3 text-[hsl(52,100%,62%)] mt-0.5 flex-shrink-0" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Resource Links */}
          <Card style={{ borderRadius: '0rem' }} className="bg-[hsl(70,10%,16%)] border-[hsl(70,10%,25%)]">
            <CardHeader>
              <CardTitle className="text-[hsl(52,100%,62%)] font-mono text-sm">RESOURCE LINKS</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 max-h-[500px] overflow-y-auto">
              <div>
                <h4 className="text-[hsl(80,80%,50%)] font-mono text-xs mb-2">GITHUB REPOS</h4>
                {resource_links.links.github_repositories.map((link, idx) => (
                  <a
                    key={idx}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-2 mb-2 bg-[hsl(70,10%,20%)] border border-[hsl(70,10%,30%)] hover:border-[hsl(52,100%,62%)] transition-colors"
                    style={{ borderRadius: '0rem' }}
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-[hsl(60,30%,96%)] font-mono text-xs">{link.title}</span>
                      <div className="flex items-center gap-2">
                        {link.stars && (
                          <span className="text-[hsl(52,100%,62%)] text-xs font-mono">{link.stars}</span>
                        )}
                        <ExternalLink className="w-3 h-3 text-[hsl(60,30%,70%)]" />
                      </div>
                    </div>
                  </a>
                ))}
              </div>
              <div>
                <h4 className="text-[hsl(80,80%,50%)] font-mono text-xs mb-2">DOCUMENTATION</h4>
                {resource_links.links.official_documentation.map((link, idx) => (
                  <a
                    key={idx}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-2 mb-2 bg-[hsl(70,10%,20%)] border border-[hsl(70,10%,30%)] hover:border-[hsl(52,100%,62%)] transition-colors"
                    style={{ borderRadius: '0rem' }}
                  >
                    <span className="text-[hsl(60,30%,96%)] font-mono text-xs flex items-center justify-between">
                      {link.title}
                      <ExternalLink className="w-3 h-3 text-[hsl(60,30%,70%)]" />
                    </span>
                  </a>
                ))}
              </div>
              <div>
                <h4 className="text-[hsl(80,80%,50%)] font-mono text-xs mb-2">TUTORIALS</h4>
                {resource_links.links.tutorials_guides.map((link, idx) => (
                  <a
                    key={idx}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-2 mb-2 bg-[hsl(70,10%,20%)] border border-[hsl(70,10%,30%)] hover:border-[hsl(52,100%,62%)] transition-colors"
                    style={{ borderRadius: '0rem' }}
                  >
                    <span className="text-[hsl(60,30%,96%)] font-mono text-xs flex items-center justify-between">
                      {link.title}
                      <ExternalLink className="w-3 h-3 text-[hsl(60,30%,70%)]" />
                    </span>
                  </a>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Generate Description CTA */}
        <Card style={{ borderRadius: '0rem' }} className="bg-[hsl(70,10%,16%)] border-[hsl(70,10%,25%)]">
          <CardContent className="p-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-[hsl(52,100%,62%)] font-mono font-bold text-lg mb-2">Ready to create the YouTube description?</h3>
                <p className="text-[hsl(60,30%,70%)] font-mono text-sm">Generate a complete video description with all findings.</p>
              </div>
              <Button
                onClick={handleGenerateDescription}
                disabled={loading}
                className="bg-[hsl(80,80%,50%)] hover:bg-[hsl(80,80%,40%)] text-[hsl(70,10%,12%)] font-mono font-bold px-8"
                style={{ borderRadius: '0rem' }}
              >
                {loading ? <Loader2 className="animate-spin mr-2" /> : <RefreshCw className="mr-2" />}
                GENERATE DESCRIPTION
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Description Output Screen
  const DescriptionScreen = () => {
    if (!activeSession?.description) return null

    const { description } = activeSession

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-mono font-bold text-[hsl(52,100%,62%)]">DESCRIPTION OUTPUT</h1>
          <div className="flex gap-3">
            <Button
              onClick={() => setEditMode(!editMode)}
              variant="outline"
              className="border-[hsl(70,10%,30%)] text-[hsl(60,30%,96%)] hover:bg-[hsl(70,10%,20%)] font-mono"
              style={{ borderRadius: '0rem' }}
            >
              {editMode ? <Eye className="mr-2" /> : <Edit className="mr-2" />}
              {editMode ? 'PREVIEW' : 'EDIT'}
            </Button>
            <Button
              onClick={() => setCurrentScreen('review')}
              variant="outline"
              className="border-[hsl(70,10%,30%)] text-[hsl(60,30%,96%)] hover:bg-[hsl(70,10%,20%)] font-mono"
              style={{ borderRadius: '0rem' }}
            >
              <X className="mr-2" />
              BACK
            </Button>
          </div>
        </div>

        {/* Action Toolbar */}
        <Card style={{ borderRadius: '0rem' }} className="bg-[hsl(70,10%,16%)] border-[hsl(70,10%,25%)]">
          <CardContent className="p-4">
            <div className="flex justify-between items-center">
              <div className="flex gap-3">
                <Button
                  onClick={handleCopyDescription}
                  className="bg-[hsl(52,100%,62%)] hover:bg-[hsl(52,100%,50%)] text-[hsl(70,10%,12%)] font-mono font-bold"
                  style={{ borderRadius: '0rem' }}
                >
                  <Copy className="mr-2" />
                  COPY TO CLIPBOARD
                </Button>
                <Button
                  onClick={() => handleDownload('txt')}
                  variant="outline"
                  className="border-[hsl(70,10%,30%)] text-[hsl(60,30%,96%)] hover:bg-[hsl(70,10%,20%)] font-mono"
                  style={{ borderRadius: '0rem' }}
                >
                  <Download className="mr-2" />
                  DOWNLOAD .TXT
                </Button>
                <Button
                  onClick={() => handleDownload('md')}
                  variant="outline"
                  className="border-[hsl(70,10%,30%)] text-[hsl(60,30%,96%)] hover:bg-[hsl(70,10%,20%)] font-mono"
                  style={{ borderRadius: '0rem' }}
                >
                  <Download className="mr-2" />
                  DOWNLOAD .MD
                </Button>
              </div>
              <div className="text-[hsl(60,30%,70%)] font-mono text-sm">
                <Hash className="inline w-4 h-4 mr-1" />
                {description.character_count} characters
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Document Preview */}
        <Card style={{ borderRadius: '0rem' }} className="bg-[hsl(70,10%,16%)] border-[hsl(70,10%,25%)]">
          <CardHeader>
            <CardTitle className="text-[hsl(52,100%,62%)] font-mono text-xl">
              {description.video_title_suggestion}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {editMode ? (
              <Textarea
                value={editedDescription}
                onChange={(e) => setEditedDescription(e.target.value)}
                className="bg-[hsl(70,10%,12%)] border-[hsl(70,10%,30%)] text-[hsl(60,30%,96%)] font-mono min-h-[600px] text-sm"
                style={{ borderRadius: '0rem' }}
              />
            ) : (
              <div className="bg-[hsl(70,10%,12%)] border border-[hsl(70,10%,30%)] p-6" style={{ borderRadius: '0rem' }}>
                <pre className="whitespace-pre-wrap font-mono text-sm text-[hsl(60,30%,96%)] overflow-x-auto">
                  {description.description_text}
                </pre>
              </div>
            )}
          </CardContent>
        </Card>

        {/* SEO Keywords */}
        <Card style={{ borderRadius: '0rem' }} className="bg-[hsl(70,10%,16%)] border-[hsl(70,10%,25%)]">
          <CardHeader>
            <CardTitle className="text-[hsl(80,80%,50%)] font-mono text-sm">SEO KEYWORDS</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {description.seo_keywords.map((keyword, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1 bg-[hsl(70,10%,25%)] text-[hsl(60,30%,96%)] font-mono text-xs border border-[hsl(70,10%,30%)]"
                  style={{ borderRadius: '0rem' }}
                >
                  {keyword}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Main Render
  return (
    <div className="min-h-screen bg-[hsl(70,10%,12%)] text-[hsl(60,30%,96%)] p-8">
      {/* Header */}
      <header className="mb-8 pb-6 border-b-2 border-[hsl(70,10%,25%)]">
        <h1 className="text-4xl font-mono font-bold text-[hsl(52,100%,62%)] mb-2">
          TECHBOT RESEARCH HUB
        </h1>
        <p className="text-[hsl(60,30%,70%)] font-mono">
          AI-Powered Research & Documentation Generator for YouTube Content Creators
        </p>
      </header>

      {/* Navigation Tabs */}
      <div className="flex gap-2 mb-8">
        {[
          { id: 'dashboard', label: 'DASHBOARD' },
          { id: 'progress', label: 'PROGRESS', disabled: currentScreen === 'dashboard' },
          { id: 'review', label: 'REVIEW', disabled: !activeSession?.result },
          { id: 'description', label: 'DESCRIPTION', disabled: !activeSession?.description },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => !tab.disabled && setCurrentScreen(tab.id as Screen)}
            disabled={tab.disabled}
            className={`px-6 py-3 font-mono font-bold transition-colors ${
              currentScreen === tab.id
                ? 'bg-[hsl(52,100%,62%)] text-[hsl(70,10%,12%)]'
                : tab.disabled
                ? 'bg-[hsl(70,10%,20%)] text-[hsl(60,30%,40%)] cursor-not-allowed'
                : 'bg-[hsl(70,10%,20%)] text-[hsl(60,30%,96%)] hover:bg-[hsl(70,10%,25%)]'
            }`}
            style={{ borderRadius: '0rem' }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Screen Content */}
      <main>
        {currentScreen === 'dashboard' && <DashboardScreen />}
        {currentScreen === 'progress' && <ProgressScreen />}
        {currentScreen === 'review' && <ReviewScreen />}
        {currentScreen === 'description' && <DescriptionScreen />}
      </main>
    </div>
  )
}
