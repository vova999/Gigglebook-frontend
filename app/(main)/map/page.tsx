'use client'

import { useState } from 'react'
import { InteractiveMap, type MapPlace } from '@/components/maps/interactive-map'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Search, MapPin } from 'lucide-react'

// Mock places data
const mockPlaces: MapPlace[] = [
  {
    id: 'place001',
    name: 'New York, USA',
    lat: 40.7128,
    lng: -74.006,
    handle: 'place001',
  },
  {
    id: 'place002',
    name: 'London, UK',
    lat: 51.5074,
    lng: -0.1278,
    handle: 'place002',
  },
  {
    id: 'place003',
    name: 'Paris, France',
    lat: 48.8566,
    lng: 2.3522,
    handle: 'place003',
  },
  {
    id: 'place004',
    name: 'Tokyo, Japan',
    lat: 35.6762,
    lng: 139.6503,
    handle: 'place004',
  },
  {
    id: 'place005',
    name: 'Sydney, Australia',
    lat: -33.8688,
    lng: 151.2093,
    handle: 'place005',
  },
]

export default function MapPage() {
  const [searchQuery, setSearchQuery] = useState('')

  const filteredPlaces = mockPlaces.filter((place) =>
    place.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="mb-2 text-3xl font-bold tracking-tight">Map</h1>
        <p className="text-muted-foreground">
          Explore places from your family history on an interactive map
        </p>
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Search Places</CardTitle>
          <CardDescription>Filter locations by name</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by place name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      {/* Map */}
      <InteractiveMap places={filteredPlaces} center={[0, 20]} zoom={1.5} />

      {/* Places List */}
      <Card>
        <CardHeader>
          <CardTitle>Places ({filteredPlaces.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {filteredPlaces.map((place) => (
              <div
                key={place.id}
                className="flex items-center justify-between rounded-lg border p-3 hover:bg-accent"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-500 text-white">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-medium">{place.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {place.lat.toFixed(4)}, {place.lng.toFixed(4)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
            {filteredPlaces.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No places found matching your search
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
