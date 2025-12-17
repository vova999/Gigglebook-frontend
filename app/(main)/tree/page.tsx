'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AncestorTree } from '@/components/charts/ancestor/AncestorTree'
import { DescendantTree } from '@/components/charts/descendant/DescendantTree'
import { RelationshipGraph } from '@/components/charts/relationship/RelationshipGraph'
import { TreeControls } from './components/TreeControls'
import { TreeSettingsDialog } from './components/TreeSettings'
import { getHomePerson, setHomePerson } from '@/lib/auth/tokens'

export type TreeView = 'ancestor' | 'descendant' | 'hourglass' | 'relationship' | 'fan'

export default function TreePage() {
  const searchParams = useSearchParams()
  const [activeView, setActiveView] = useState<TreeView>('ancestor')
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null)
  const [navigationHistory, setNavigationHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [settingsOpen, setSettingsOpen] = useState(false)

  // Load initial person from URL or use home person
  useEffect(() => {
    const personId = searchParams.get('person')
    const view = searchParams.get('view') as TreeView

    if (view && ['ancestor', 'descendant', 'hourglass', 'relationship', 'fan'].includes(view)) {
      setActiveView(view)
    }

    if (personId) {
      setSelectedPersonId(personId)
      setNavigationHistory([personId])
      setHistoryIndex(0)
    } else {
      // Load home person from tree settings
      const homePerson = getHomePerson()
      if (homePerson) {
        setSelectedPersonId(homePerson)
        setNavigationHistory([homePerson])
        setHistoryIndex(0)
      }
    }
  }, [searchParams])

  const handlePersonSelect = (personId: string) => {
    // Add to history
    const newHistory = navigationHistory.slice(0, historyIndex + 1)
    newHistory.push(personId)

    // Keep only last 100 items
    if (newHistory.length > 100) {
      newHistory.shift()
    }

    setNavigationHistory(newHistory)
    setHistoryIndex(newHistory.length - 1)
    setSelectedPersonId(personId)

    // Update URL
    const params = new URLSearchParams(window.location.search)
    params.set('person', personId)
    params.set('view', activeView)
    window.history.pushState(null, '', `?${params.toString()}`)
  }

  const handleBack = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1
      setHistoryIndex(newIndex)
      setSelectedPersonId(navigationHistory[newIndex])
    }
  }

  const handleForward = () => {
    if (historyIndex < navigationHistory.length - 1) {
      const newIndex = historyIndex + 1
      setHistoryIndex(newIndex)
      setSelectedPersonId(navigationHistory[newIndex])
    }
  }

  const handleHome = () => {
    const homePerson = getHomePerson()
    if (homePerson && homePerson !== selectedPersonId) {
      handlePersonSelect(homePerson)
    }
  }

  const renderTreeView = () => {
    if (!selectedPersonId) {
      return (
        <div className="flex items-center justify-center h-[600px] text-muted-foreground">
          <p>Please select a person to view the family tree</p>
        </div>
      )
    }

    // Render the appropriate tree view based on active tab
    switch (activeView) {
      case 'ancestor':
        return (
          <div className="w-full h-[600px]">
            <AncestorTree personId={selectedPersonId} onPersonSelect={handlePersonSelect} />
          </div>
        )
      case 'descendant':
        return (
          <div className="w-full h-[600px]">
            <DescendantTree personId={selectedPersonId} onPersonSelect={handlePersonSelect} />
          </div>
        )
      case 'relationship':
        return (
          <div className="w-full h-[600px]">
            <RelationshipGraph personId={selectedPersonId} onPersonSelect={handlePersonSelect} />
          </div>
        )
      case 'hourglass':
      case 'fan':
        // TODO: Implement other tree views
        return (
          <div className="flex items-center justify-center h-[600px] text-muted-foreground">
            <p>{activeView.charAt(0).toUpperCase() + activeView.slice(1)} view coming soon...</p>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="mb-2 text-3xl font-bold tracking-tight">Family Tree</h1>
        <p className="text-muted-foreground">
          Explore your family connections through interactive visualizations
        </p>
      </div>

      {/* Chart Tabs */}
      <Tabs value={activeView} onValueChange={(v) => setActiveView(v as TreeView)} className="space-y-4">
        <TabsList>
          <TabsTrigger value="ancestor">Ancestor Tree</TabsTrigger>
          <TabsTrigger value="descendant">Descendant Tree</TabsTrigger>
          <TabsTrigger value="hourglass">Hourglass</TabsTrigger>
          <TabsTrigger value="relationship">Relationship</TabsTrigger>
          <TabsTrigger value="fan">Fan Chart</TabsTrigger>
        </TabsList>

        <TabsContent value={activeView} className="space-y-4">
          <div className="relative">
            {/* Navigation Controls */}
            <TreeControls
              onBack={handleBack}
              onForward={handleForward}
              onHome={handleHome}
              onSettings={() => setSettingsOpen(true)}
              canGoBack={historyIndex > 0}
              canGoForward={historyIndex < navigationHistory.length - 1}
              selectedPersonId={selectedPersonId}
            />

            {/* Tree Visualization */}
            {renderTreeView()}
          </div>
        </TabsContent>
      </Tabs>

      {/* Settings Dialog */}
      <TreeSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        activeView={activeView}
      />
    </div>
  )
}
