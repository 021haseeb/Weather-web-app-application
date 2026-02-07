import React, { useState, useRef } from 'react';
import {
  Camera,
  FileText,
  CheckCircle,
  MapPin,
  X,
  Image,
  Loader2
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Modal, ModalFooter } from '../ui/Modal';
import { WeatherBadge } from './WeatherBadge';
import { validateImageFile, fileToDataUrl } from '../../services/storageService';

const POST_TYPES = [
  {
    type: 'photo',
    icon: Camera,
    label: 'Weather Photo',
    description: 'Share a photo of the current weather'
  },
  {
    type: 'report',
    icon: FileText,
    label: 'Community Report',
    description: 'Report weather conditions in your area'
  },
  {
    type: 'checkin',
    icon: CheckCircle,
    label: 'Check In',
    description: 'Check in with the current weather'
  }
];

const QUICK_REPORTS = [
  'Heavy rain right now!',
  'Beautiful sunny day!',
  'Getting cloudy',
  'Strong winds today',
  'Perfect weather for a walk',
  'Storm approaching',
  'Fog everywhere',
  'Rainbow spotted!'
];

const CreatePost = ({
  isOpen,
  onClose,
  onSubmit,
  location,
  weather,
  unit = 'metric'
}) => {
  const [step, setStep] = useState('type'); // 'type' | 'content'
  const [postType, setPostType] = useState(null);
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const fileInputRef = useRef(null);

  const reset = () => {
    setStep('type');
    setPostType(null);
    setContent('');
    setImageFile(null);
    setImagePreview(null);
    setError(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSelectType = (type) => {
    setPostType(type);
    setStep('content');
    setError(null);
  };

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    try {
      setImageFile(file);
      const preview = await fileToDataUrl(file);
      setImagePreview(preview);
      setError(null);
    } catch (err) {
      setError('Failed to load image');
    }
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleQuickReport = (text) => {
    setContent(text);
  };

  const handleSubmit = async () => {
    if (!postType) return;
    if (postType === 'photo' && !imageFile) {
      setError('Please select an image');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await onSubmit({
        type: postType,
        content,
        imageFile,
        weatherSnapshot: weather
          ? {
              temp: weather.main?.temp,
              condition: weather.weather?.[0]?.main,
              icon: weather.weather?.[0]?.icon,
              humidity: weather.main?.humidity,
              windSpeed: weather.wind?.speed
            }
          : null
      });
      handleClose();
    } catch (err) {
      console.error('Error creating post:', err);
      setError(err.message || 'Failed to create post');
    } finally {
      setSubmitting(false);
    }
  };

  const canSubmit = () => {
    if (!postType) return false;
    if (postType === 'photo') return !!imageFile;
    if (postType === 'report') return content.trim().length > 0;
    return true; // checkin doesn't require content
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={step === 'type' ? 'Create Post' : getTypeLabel(postType)}
      size="md"
    >
      {step === 'type' ? (
        <div className="space-y-3">
          {POST_TYPES.map(({ type, icon: Icon, label, description }) => (
            <button
              key={type}
              onClick={() => handleSelectType(type)}
              className="w-full p-4 text-left bg-[var(--secondary)] hover:bg-[var(--secondary)]/80 rounded-lg transition-colors flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-full bg-[var(--primary)]/10 flex items-center justify-center">
                <Icon className="h-6 w-6 text-[var(--primary)]" />
              </div>
              <div>
                <p className="font-medium">{label}</p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  {description}
                </p>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Location and Weather */}
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1 text-[var(--muted-foreground)]">
              <MapPin className="h-4 w-4" />
              {location?.name || 'Unknown Location'}
            </span>
            {weather && (
              <WeatherBadge
                weather={{
                  temp: weather.main?.temp,
                  condition: weather.weather?.[0]?.main,
                  icon: weather.weather?.[0]?.icon,
                  humidity: weather.main?.humidity
                }}
                unit={unit}
              />
            )}
          </div>

          {/* Photo upload for photo type */}
          {postType === 'photo' && (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleImageSelect}
                className="hidden"
              />

              {imagePreview ? (
                <div className="relative aspect-video rounded-lg overflow-hidden bg-[var(--secondary)]">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                  <button
                    onClick={handleRemoveImage}
                    className="absolute top-2 right-2 p-1 bg-black/50 rounded-full hover:bg-black/70 transition-colors"
                  >
                    <X className="h-4 w-4 text-white" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full aspect-video rounded-lg border-2 border-dashed border-[var(--border)] hover:border-[var(--primary)] transition-colors flex flex-col items-center justify-center gap-2"
                >
                  <Image className="h-8 w-8 text-[var(--muted-foreground)]" />
                  <span className="text-sm text-[var(--muted-foreground)]">
                    Tap to add a photo
                  </span>
                </button>
              )}
            </div>
          )}

          {/* Content input */}
          <div>
            <textarea
              placeholder={
                postType === 'photo'
                  ? 'Add a caption (optional)...'
                  : postType === 'report'
                  ? 'What\'s the weather like?'
                  : 'Add a note (optional)...'
              }
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={500}
              rows={3}
              className="w-full px-3 py-2 bg-[var(--secondary)] border border-[var(--border)] rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            />
            <p className="text-xs text-[var(--muted-foreground)] text-right mt-1">
              {content.length}/500
            </p>
          </div>

          {/* Quick reports for report type */}
          {postType === 'report' && (
            <div>
              <p className="text-sm text-[var(--muted-foreground)] mb-2">
                Quick reports:
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_REPORTS.map((text) => (
                  <button
                    key={text}
                    onClick={() => handleQuickReport(text)}
                    className={cn(
                      'px-3 py-1 text-sm rounded-full transition-colors',
                      content === text
                        ? 'bg-[var(--primary)] text-white'
                        : 'bg-[var(--secondary)] hover:bg-[var(--secondary)]/80'
                    )}
                  >
                    {text}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Error message */}
          {error && (
            <p className="text-sm text-[var(--destructive)]">{error}</p>
          )}

          {/* Footer */}
          <ModalFooter>
            <Button variant="outline" onClick={() => setStep('type')}>
              Back
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!canSubmit() || submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Posting...
                </>
              ) : (
                'Post'
              )}
            </Button>
          </ModalFooter>
        </div>
      )}
    </Modal>
  );
};

const getTypeLabel = (type) => {
  switch (type) {
    case 'photo':
      return 'Share Weather Photo';
    case 'report':
      return 'Community Report';
    case 'checkin':
      return 'Check In';
    default:
      return 'Create Post';
  }
};

export { CreatePost };
