/*
  From Uiverse.io by satyamchaudharydev - https://uiverse.io/satyamchaudharydev/afraid-yak-30
  MIT License, Copyright (c) satyamchaudharydev (satyam)
*/
import React from 'react'
import './DocDownloadButton.css'

export default function DocDownloadButton({
  tooltip = 'Download',
  label = 'Download',
  onClick,
  disabled = false,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="ghum-doc-dl-btn"
      data-tooltip={tooltip}
      title={tooltip}
    >
      <div className="ghum-doc-dl-wrapper">
        <div className="ghum-doc-dl-text">{label}</div>
        <span className="ghum-doc-dl-icon" aria-hidden="true">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            role="img"
            width="2em"
            height="2em"
            preserveAspectRatio="xMidYMid meet"
            viewBox="0 0 24 24"
          >
            <path
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M12 15V3m0 12l-4-4m4 4l4-4M2 17l.621 2.485A2 2 0 0 0 4.561 21h14.878a2 2 0 0 0 1.94-1.515L22 17"
            />
          </svg>
        </span>
      </div>
    </button>
  )
}
