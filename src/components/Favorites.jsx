import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, MapPin, Trash2, Search, Plus, X, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { cn } from '../lib/utils';

const Favorites = ({ favorites, addFavorite, removeFavorite, setLocation }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [newLocation, setNewLocation] = useState('');
  const [filteredFavorites, setFilteredFavorites] = useState(favorites);
  const [isLoading, setIsLoading] = useState(false);
  const [addError, setAddError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const filtered = favorites.filter(fav =>
      fav.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      fav.country?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredFavorites(filtered);
  }, [favorites, searchTerm]);

  const handleAddLocation = async () => {
    if (!newLocation.trim()) return;

    setIsLoading(true);
    setAddError(null);

    try {
      const API_KEY = import.meta.env.VITE_OPENWEATHERMAP_API_KEY;
      const response = await fetch(
        `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(newLocation)}&limit=1&appid=${API_KEY}`
      );
      const data = await response.json();

      if (data && data.length > 0) {
        const location = data[0];
        addFavorite({
          id: Date.now(),
          name: location.name,
          country: location.country,
          state: location.state || '',
          coord: { lat: location.lat, lon: location.lon }
        });
        setNewLocation('');
        setIsAdding(false);
      } else {
        setAddError(`No location found for "${newLocation}"`);
      }
    } catch (error) {
      console.error('Error adding location:', error);
      setAddError('Failed to add location. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectLocation = (favorite) => {
    navigate('/', { state: { location: { ...favorite.coord, name: favorite.name, country: favorite.country } } });
  };

  const handleRemoveFavorite = (e, id) => {
    e.stopPropagation();
    removeFavorite(id);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Heart className="h-8 w-8 text-red-500" />
          <div>
            <h1 className="text-2xl font-bold">Favorites</h1>
            <p className="text-muted-foreground">{favorites.length} saved location{favorites.length !== 1 ? 's' : ''}</p>
          </div>
        </div>
        <Button onClick={() => setIsAdding(!isAdding)} variant={isAdding ? "secondary" : "default"}>
          {isAdding ? <X className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
          {isAdding ? 'Cancel' : 'Add Location'}
        </Button>
      </div>

      {/* Add Location Form */}
      {isAdding && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Add New Location</CardTitle>
            <CardDescription>Enter a city name to add to your favorites</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Input
                placeholder="Enter city name..."
                value={newLocation}
                onChange={(e) => {
                  setNewLocation(e.target.value);
                  setAddError(null);
                }}
                onKeyPress={(e) => e.key === 'Enter' && !isLoading && handleAddLocation()}
                disabled={isLoading}
                className="flex-1"
              />
              <Button onClick={handleAddLocation} disabled={isLoading || !newLocation.trim()}>
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Add'}
              </Button>
            </div>
            {addError && <p className="text-destructive text-sm mt-2">{addError}</p>}
          </CardContent>
        </Card>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search favorites..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Favorites Grid */}
      {filteredFavorites.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <Heart className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No favorites yet</h3>
            <p className="text-muted-foreground mb-4">Add locations to quickly access their weather</p>
            <Button onClick={() => setIsAdding(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Location
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFavorites.map((favorite) => (
            <Card
              key={favorite.id}
              className="cursor-pointer hover:border-primary transition-colors group"
              onClick={() => handleSelectLocation(favorite)}
            >
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3">
                    <MapPin className="h-5 w-5 text-primary mt-0.5" />
                    <div>
                      <h3 className="font-medium">{favorite.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {favorite.state && `${favorite.state}, `}{favorite.country}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {favorite.coord?.lat?.toFixed(2)}°, {favorite.coord?.lon?.toFixed(2)}°
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                    onClick={(e) => handleRemoveFavorite(e, favorite.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default Favorites;
