import React, {useCallback, useState} from 'react';
import {useMapsLibrary} from '@vis.gl/react-google-maps';
import {Search, X, MapPin, Loader2} from 'lucide-react';
import {useAutocompleteSuggestions} from '../hooks/useAutocompleteSuggestions';

export interface SelectedLocation {
  name: string;
  address: string;
  lat: number;
  lng: number;
}

interface PlaceSearchBoxProps {
  onSelectLocation: (loc: SelectedLocation) => void;
}

export const PlaceSearchBox: React.FC<PlaceSearchBoxProps> = ({
  onSelectLocation,
}) => {
  const placesLib = useMapsLibrary('places');
  const [inputValue, setInputValue] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  const {suggestions, isLoading, error, retry, resetSession} =
    useAutocompleteSuggestions(inputValue);

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      const place = suggestion.placePrediction.toPlace();
      try {
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location'],
        });
        if (place.location) {
          onSelectLocation({
            name: place.displayName || suggestion.placePrediction.text.text,
            address: place.formattedAddress || suggestion.placePrediction.text.text,
            lat: place.location.lat(),
            lng: place.location.lng(),
          });
        }
        setInputValue('');
        setIsOpen(false);
        resetSession();
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      }
    },
    [placesLib, onSelectLocation, resetSession]
  );

  return (
    <div className="relative w-full sm:w-72">
      <div className="flex items-center bg-[#0F0F12] border border-[#26262E] focus-within:border-[#E10600] rounded-lg px-2.5 py-1.5 transition-colors">
        <Search className="w-3.5 h-3.5 text-[#A1A1AA] shrink-0 mr-2" />
        <input
          type="text"
          value={inputValue}
          onChange={e => {
            setInputValue(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="Search any area or building..."
          className="bg-transparent text-xs text-white placeholder-[#71717A] focus:outline-none w-full"
          aria-label="Search affected area on Google Maps"
        />
        {isLoading && (
          <Loader2 className="w-3.5 h-3.5 text-[#4DD0E1] animate-spin shrink-0 ml-1" />
        )}
        {inputValue && !isLoading && (
          <button
            type="button"
            onClick={() => {
              setInputValue('');
              resetSession();
              setIsOpen(false);
            }}
            className="text-[#A1A1AA] hover:text-white ml-1 cursor-pointer"
            aria-label="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {isOpen && (suggestions.length > 0 || error) && (
        <div className="absolute left-0 right-0 mt-1.5 bg-[#0F0F12] border border-[#26262E] rounded-lg shadow-2xl z-50 overflow-hidden max-h-64 overflow-y-auto">
          {error && (
            <div className="p-2.5 text-[11px] text-[#FF8F00] flex items-center justify-between gap-2">
              <span>Location search unavailable.</span>
              <button
                type="button"
                onClick={retry}
                className="px-2 py-0.5 bg-[#26262E] hover:bg-[#E10600] text-white rounded text-[10px] font-semibold cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}
          {suggestions.map((suggestion, idx) => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            return (
              <button
                key={pred.placeId || idx}
                type="button"
                onClick={() => void handleSelectSuggestion(suggestion)}
                className="w-full text-left px-3 py-2 text-xs text-[#F4F4F5] hover:bg-[#17171C] border-b border-[#26262E]/60 last:border-none flex items-start gap-2 transition-colors cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-[#E10600] shrink-0 mt-0.5" />
                <span className="truncate">{pred.text.text}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
