/**
 * Chatbot Feedback Component
 * Allows users to provide feedback on chatbot responses
 * Requirements: 19.1, 19.2, 19.3
 */

import React, { useState } from 'react';

const ChatbotFeedback = ({ messageId, onSubmitFeedback }) => {
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [rating, setRating] = useState(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleThumbsUp = () => {
    submitFeedback('positive', '');
  };

  const handleThumbsDown = () => {
    setShowFeedbackForm(true);
    setRating('negative');
  };

  const submitFeedback = async (feedbackRating, text) => {
    try {
      await window.electron.invoke('submit-chatbot-feedback', {
        messageId,
        rating: feedbackRating,
        feedback: text,
        timestamp: new Date().toISOString(),
      });

      setSubmitted(true);
      if (onSubmitFeedback) {
        onSubmitFeedback({ rating: feedbackRating, feedback: text });
      }

      // Hide form after 2 seconds
      setTimeout(() => {
        setShowFeedbackForm(false);
        setSubmitted(false);
      }, 2000);
    } catch (error) {
      console.error('Failed to submit feedback:', error);
    }
  };

  const handleSubmitForm = () => {
    submitFeedback(rating, feedbackText);
    setFeedbackText('');
  };

  if (submitted) {
    return (
      <div className="flex items-center space-x-2 text-green-400 text-xs">
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
        </svg>
        <span>Thank you for your feedback!</span>
      </div>
    );
  }

  return (
    <div className="mt-2">
      {!showFeedbackForm ? (
        <div className="flex items-center space-x-2">
          <button
            onClick={handleThumbsUp}
            className="text-gray-400 hover:text-green-400 transition-colors"
            title="Helpful"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
            </svg>
          </button>
          <button
            onClick={handleThumbsDown}
            className="text-gray-400 hover:text-red-400 transition-colors"
            title="Not helpful"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018a2 2 0 01.485.06l3.76.94m-7 10v5a2 2 0 002 2h.096c.5 0 .905-.405.905-.904 0-.715.211-1.413.608-2.008L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5" />
            </svg>
          </button>
        </div>
      ) : (
        <div className="bg-gray-800 rounded-lg p-3 mt-2">
          <p className="text-xs text-gray-300 mb-2">What could be improved?</p>
          <textarea
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            placeholder="Optional: Tell us more..."
            rows={2}
            className="w-full px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-xs placeholder-gray-400 focus:outline-none focus:border-blue-500 resize-none"
          />
          <div className="flex items-center justify-end space-x-2 mt-2">
            <button
              onClick={() => setShowFeedbackForm(false)}
              className="px-3 py-1 text-gray-400 hover:text-white text-xs transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmitForm}
              className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded transition-colors"
            >
              Submit
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatbotFeedback;
