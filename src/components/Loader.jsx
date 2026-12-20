import React from 'react'

export default function Loader({ done }) {
  return (
    <div className={`loader ${done ? 'loader--done' : ''}`} aria-hidden={done}>
      <div className="loader-mark">EV</div>
      <div className="loader-line"><span /></div>
      <p>ENTERING THE UNIVERSE</p>
    </div>
  )
}
