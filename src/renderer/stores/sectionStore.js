import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Section State Store
 * Manages section state with context preservation
 * Requirements: 18.1, 18.2
 */
const useSectionStore = create(
  persist(
    (set, get) => ({
      // Current active section
      activeSection: 'image', // Default to image for backward compatibility
      
      // Mode for each section (simple/advanced)
      sectionModes: {
        text: 'simple',
        image: 'simple',
        video: 'simple',
        audio: 'simple'
      },
      
      // Section-specific state preservation
      sectionStates: {
        text: {
          conversation: [],
          selectedModel: null,
          parameters: {
            temperature: 0.7,
            maxTokens: 2048,
            topP: 0.9,
            topK: 40
          }
        },
        image: {
          prompt: '',
          negativePrompt: '',
          selectedModel: null,
          style: 'auto',
          aspectRatio: '1:1',
          quality: 'standard',
          batchSize: 1,
          results: []
        },
        video: {
          prompt: '',
          selectedModel: null,
          inputImage: null,
          parameters: {
            frameRate: 24,
            duration: 3,
            aspectRatio: '16:9',
            motion: 'medium'
          },
          results: []
        },
        audio: {
          prompt: '',
          selectedModel: null,
          audioType: 'tts', // 'tts' | 'music' | 'effects'
          parameters: {
            voice: 'default',
            emotion: 'neutral',
            language: 'en',
            duration: 10
          },
          results: []
        }
      },
      
      // Actions
      setActiveSection: (section) => set({ activeSection: section }),
      
      setSectionMode: (section, mode) => set((state) => ({
        sectionModes: {
          ...state.sectionModes,
          [section]: mode
        }
      })),
      
      updateSectionState: (section, updates) => set((state) => ({
        sectionStates: {
          ...state.sectionStates,
          [section]: {
            ...state.sectionStates[section],
            ...updates
          }
        }
      })),
      
      getSectionState: (section) => get().sectionStates[section],
      
      getSectionMode: (section) => get().sectionModes[section],
      
      resetSectionState: (section) => {
        const defaultStates = {
          text: {
            conversation: [],
            selectedModel: null,
            parameters: {
              temperature: 0.7,
              maxTokens: 2048,
              topP: 0.9,
              topK: 40
            }
          },
          image: {
            prompt: '',
            negativePrompt: '',
            selectedModel: null,
            style: 'auto',
            aspectRatio: '1:1',
            quality: 'standard',
            batchSize: 1,
            results: []
          },
          video: {
            prompt: '',
            selectedModel: null,
            inputImage: null,
            parameters: {
              frameRate: 24,
              duration: 3,
              aspectRatio: '16:9',
              motion: 'medium'
            },
            results: []
          },
          audio: {
            prompt: '',
            selectedModel: null,
            audioType: 'tts',
            parameters: {
              voice: 'default',
              emotion: 'neutral',
              language: 'en',
              duration: 10
            },
            results: []
          }
        };
        
        set((state) => ({
          sectionStates: {
            ...state.sectionStates,
            [section]: defaultStates[section]
          }
        }));
      }
    }),
    {
      name: 'section-storage',
      partialize: (state) => ({
        activeSection: state.activeSection,
        sectionModes: state.sectionModes,
        sectionStates: state.sectionStates
      })
    }
  )
);

export default useSectionStore;
