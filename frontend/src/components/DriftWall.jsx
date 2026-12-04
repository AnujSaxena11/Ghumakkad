import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

const DEFAULT_ITEMS = Array.from({ length: 15 }, (_, i) => {
  const ids = [1015, 1025, 1039, 1043, 1044, 1050, 1062, 1069, 1074, 1080, 1084, 106, 110, 133, 164]
  return {
    image: `https://picsum.photos/id/${ids[i % ids.length]}/600/400`,
    title: `Tile ${i + 1}`,
    href: undefined,
  }
})

const cx = (...parts) => parts.filter(Boolean).join(' ')

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const columnFactor = (index, variance) => {
  const pseudo = ((index * 0.6180339887 + 0.35) % 1) * 2 - 1
  return 1 + variance * pseudo
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

export default function DriftWall({
  items = DEFAULT_ITEMS,
  columns = 4,
  tileWidth = 180,
  tileHeight = 132,
  gap = 18,
  radius = 14,
  tilt = 0,
  turn = 0,
  roll = 0,
  perspective = 1200,
  depth = 120,
  speed = 48,
  direction = 'up',
  variance = 0.45,
  parallax = 0.5,
  pauseOnHover = false,
  lift = 55,
  fade = 0.5,
  dim = 0.65,
  grayscale = false,
  overlayColor = '#000000',
  className = '',
  style = {},
  noDuplicates = true,
  onTileClick,
}) {
  const containerRef = useRef(null)
  const planeRef = useRef(null)
  const trackRefs = useRef([])
  const rafRef = useRef(null)

  const offsetsRef = useRef([])
  const velocitiesRef = useRef([])
  const hoveredColRef = useRef(-1)
  const wallHoveredRef = useRef(false)
  const pointerRef = useRef({ x: 0, y: 0 })
  const pointerDampedRef = useRef({ x: 0, y: 0 })
  const lastTsRef = useRef(null)

  const [containerHeight, setContainerHeight] = useState(500)
  const [activeId, setActiveId] = useState(null)
  const activeIdRef = useRef(null)
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    setReduced(prefersReducedMotion())
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e) => setReduced(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const columnItems = useMemo(() => {
    // Strict deduplication of items before distributing to ensure 100% uniqueness
    const seen = new Set()
    const uniqueItems = []
    items.forEach((item) => {
      // Also filter out completed voyages or full capacity voyages from community wall
      if (item.status === 'completed' || item.isCompleted === true) return
      const spots = item.spotsRemaining ?? item.spotsLeft ?? 2
      if (spots <= 0) return

      const key = (item.code || item.id || item.title || '').trim().toUpperCase()
      if (key && !seen.has(key)) {
        seen.add(key)
        uniqueItems.push(item)
      } else if (!key) {
        uniqueItems.push(item)
      }
    })

    const actualCols = noDuplicates ? Math.max(1, Math.min(columns, uniqueItems.length)) : columns
    const cols = Array.from({ length: actualCols }, () => [])

    // Distribute each unique item across columns once
    uniqueItems.forEach((item, i) => cols[i % actualCols].push(item))
    return cols
  }, [items, columns, noDuplicates])

  const columnMeta = useMemo(() => {
    const unit = tileHeight + gap
    return columnItems.map((col) => {
      const copyHeight = Math.max(unit, col.length * unit)
      const copies = noDuplicates ? 1 : Math.max(2, Math.ceil((containerHeight * 1.8) / copyHeight) + 1)
      return { copyHeight, copies }
    });
  }, [columnItems, tileHeight, gap, containerHeight, noDuplicates])

  useIsomorphicLayoutEffect(() => {
    if (!containerRef.current) return
    const ro = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.height > 0) {
        setContainerHeight(entry.contentRect.height)
      }
    })
    ro.observe(containerRef.current)
    return () => ro.disconnect()
  }, [])

  const baseVelocities = useMemo(() => {
    const dirSign = direction === 'up' ? 1 : -1
    return columnItems.map((_, c) => {
      const altSign = c % 2 === 0 ? 1 : -1
      return speed * columnFactor(c, variance) * dirSign * altSign
    })
  }, [columnItems, speed, direction, variance])

  useEffect(() => {
    offsetsRef.current = columnMeta.map((meta, c) => meta.copyHeight * ((c * 0.37) % 1))
    velocitiesRef.current = columnItems.map(() => 0)
  }, [columnMeta, columnItems])

  const applyPlaneTransform = useCallback(
    (px, py) => {
      const plane = planeRef.current
      if (!plane) return
      plane.style.transform =
        `translate(-50%, -50%) scale(1.15) ` +
        `rotateX(${tilt + py}deg) rotateY(${turn + px}deg) rotateZ(${roll}deg) ` +
        `translateZ(${-depth}px)`
    },
    [tilt, turn, roll, depth]
  )

  useEffect(() => {
    const animate = (ts) => {
      if (lastTsRef.current === null) lastTsRef.current = ts
      const dt = Math.min(0.05, Math.max(0, ts - lastTsRef.current) / 1000)
      lastTsRef.current = ts

      const maxTilt = parallax * 8
      const targetX = pointerRef.current.x * maxTilt
      const targetY = -pointerRef.current.y * maxTilt
      const damp = 1 - Math.exp(-dt / 0.12)
      pointerDampedRef.current.x += (targetX - pointerDampedRef.current.x) * damp
      pointerDampedRef.current.y += (targetY - pointerDampedRef.current.y) * damp
      applyPlaneTransform(pointerDampedRef.current.x, pointerDampedRef.current.y)

      if (!reduced) {
        for (let c = 0; c < trackRefs.current.length; c++) {
          const meta = columnMeta[c]
          if (!meta) continue
          const paused = wallHoveredRef.current && pauseOnHover
          const factor = paused || hoveredColRef.current === c ? 0 : 1
          const target = baseVelocities[c] * factor

          const ease = 1 - Math.exp(-dt / (target === 0 ? 0.16 : 0.28))
          velocitiesRef.current[c] += (target - velocitiesRef.current[c]) * ease
          let next = (offsetsRef.current[c] ?? 0) + velocitiesRef.current[c] * dt
          next = ((next % meta.copyHeight) + meta.copyHeight) % meta.copyHeight
          offsetsRef.current[c] = next

          const el = trackRefs.current[c]
          if (el) el.style.transform = `translate3d(0, ${-next}px, 0)`
        }
      } else {
        for (let c = 0; c < trackRefs.current.length; c++) {
          const el = trackRefs.current[c]
          const meta = columnMeta[c]
          if (el && meta) el.style.transform = `translate3d(0, ${-(offsetsRef.current[c] ?? 0)}px, 0)`
        }
      }

      rafRef.current = requestAnimationFrame(animate)
    }

    rafRef.current = requestAnimationFrame(animate)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      rafRef.current = null
      lastTsRef.current = null
    }
  }, [baseVelocities, columnMeta, pauseOnHover, parallax, reduced, applyPlaneTransform])

  const activate = useCallback((id, index) => {
    activeIdRef.current = id
    hoveredColRef.current = index
    setActiveId(id)
  }, [])

  const release = useCallback(() => {
    activeIdRef.current = null
    hoveredColRef.current = -1
    setActiveId(null)
  }, [])

  const handlePointerMove = useCallback(
    (e) => {
      const rect = containerRef.current?.getBoundingClientRect()
      if (!rect) return
      if (parallax > 0 && !reduced) {
        pointerRef.current = {
          x: (e.clientX - rect.left) / rect.width - 0.5,
          y: (e.clientY - rect.top) / rect.height - 0.5,
        }
      }
      const hit = document.elementFromPoint(e.clientX, e.clientY)
      const tile = hit && hit.closest ? hit.closest('[data-tile-id]') : null
      if (!tile) return
      const id = tile.dataset.tileId ?? null
      if (id === activeIdRef.current) return
      activeIdRef.current = id
      hoveredColRef.current = Number(tile.dataset.col)
      setActiveId(id)
    },
    [parallax, reduced]
  )

  const handlePointerLeaveWall = useCallback(() => {
    wallHoveredRef.current = false
    pointerRef.current = { x: 0, y: 0 }
    release()
  }, [release])

  const maskStyle = fade > 0
    ? 'radial-gradient(ellipse 80% 84% at 50% 50%, #000 var(--dw-edge), transparent 100%), ' +
      'linear-gradient(to top, #000 var(--dw-edge), transparent 100%)'
    : undefined

  const cssVars = useMemo(
    () => ({
      '--dw-tile-w': `${tileWidth}px`,
      '--dw-tile-h': `${tileHeight}px`,
      '--dw-gap': `${gap}px`,
      '--dw-radius': `${radius}px`,
      '--dw-lift': `${lift}px`,
      '--dw-dim': dim,
      '--dw-gray': grayscale ? 1 : 0,
      '--dw-overlay': overlayColor,
      '--dw-edge': `${Math.max(0, (1 - fade) * 100)}%`,
      perspective: `${perspective}px`,
      perspectiveOrigin: '50% 50%',
      WebkitMaskImage: maskStyle,
      maskImage: maskStyle,
      WebkitMaskComposite: 'source-in',
      maskComposite: 'intersect',
      ...style,
    }),
    [tileWidth, tileHeight, gap, radius, lift, dim, grayscale, overlayColor, fade, perspective, maskStyle, style]
  )

  const tileClass = cx(
    'group/tile relative block flex-none cursor-pointer outline-none',
    'w-full h-[calc(var(--dw-tile-h)+var(--dw-gap))] [transform-style:preserve-3d]'
  )

  const innerClass = cx(
    'pointer-events-none absolute inset-[calc(var(--dw-gap)/2)] block overflow-hidden bg-[#1A1816]',
    'rounded-[var(--dw-radius)] opacity-[var(--dw-dim)] [transform:translateZ(0)]',
    'transition-[transform,opacity,box-shadow] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
    'group-[.is-active]/tile:opacity-100 group-[.is-active]/tile:[transform:translateZ(var(--dw-lift))]',
    'group-[.is-active]/tile:shadow-[0_24px_50px_-12px_rgba(0,0,0,0.8),0_0_0_1.5px_rgba(245,184,46,0.5)]',
    'group-focus-visible/tile:opacity-100 group-focus-visible/tile:[transform:translateZ(var(--dw-lift))]',
    'group-focus-visible/tile:shadow-[0_24px_50px_-12px_rgba(0,0,0,0.8),0_0_0_2px_rgba(245,184,46,0.9)]'
  )

  const imgClass = cx(
    'block h-full w-full select-none object-cover',
    '[filter:grayscale(var(--dw-gray))_saturate(0.95)]',
    'transition-[filter,transform] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
    'group-[.is-active]/tile:[filter:grayscale(0)_saturate(1.1)] group-[.is-active]/tile:scale-105 group-focus-visible/tile:[filter:grayscale(0)_saturate(1.1)]'
  )

  const overlayClass = cx(
    'pointer-events-none absolute inset-0 bg-[var(--dw-overlay)] opacity-[0.38]',
    'transition-opacity duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
    'group-[.is-active]/tile:opacity-0 group-focus-visible/tile:opacity-0'
  )

  const renderTile = (item, id, colIndex) => {
    const inner = (
      <span className={innerClass}>
        <img
          src={item.image}
          alt={item.title ?? ''}
          loading="lazy"
          decoding="async"
          draggable={false}
          className={imgClass}
        />
        <span className={overlayClass} aria-hidden="true" />

        {/* Comprehensive Expedition Card Information: Trip Name, Where To & Created By */}
        <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/95 via-black/60 to-transparent flex flex-col justify-end pointer-events-none transition-all duration-300">
          {/* 1. Trip Name */}
          <span className="text-[12px] sm:text-[13px] font-brand font-black text-[#FDF0D5] tracking-wide truncate drop-shadow-sm leading-tight">
            {item.title || 'Expedition Voyage'}
          </span>

          {/* 2. Where to (Destination / Route) */}
          <div className="text-[10px] text-[#F5B82E] font-semibold tracking-tight truncate drop-shadow-sm flex items-center gap-1 mt-1 leading-none">
            <svg viewBox="0 0 24 24" className="w-3 h-3 text-[#F5B82E] shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span className="truncate">{item.destination || item.whereTo || item.subtitle || 'India Expedition'}</span>
          </div>

          {/* 3. Created by Host Line */}
          <div className="text-[9.5px] text-[#FDF0D5]/75 font-medium truncate mt-1 flex items-center gap-1 leading-none">
            <span className="text-[#C1121F] font-bold text-[10px]">✦</span>
            <span className="truncate">Created by <strong className="text-[#FDF0D5] font-semibold">{item.hostName || item.host || item.createdBy || 'Explorer'}</strong></span>
          </div>
        </div>

        {/* Top Badges: Code (Left) & Spots Remaining (Right) */}
        <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between pointer-events-none z-10">
          {item.code ? (
            <span className="px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-md border border-white/20 text-[9px] font-mono font-bold text-[#FDF0D5] shadow-sm">
              #{item.code}
            </span>
          ) : <span />}

          {(item.spotsRemaining !== undefined || item.spotsLeft !== undefined || item.badge) && (
            <span className="px-2 py-0.5 rounded-md bg-[#C1121F]/90 backdrop-blur-md border border-[#C1121F]/40 text-[8.5px] font-mono font-black text-[#FDF0D5] uppercase tracking-wider shadow-sm">
              {item.spotsRemaining !== undefined
                ? `${item.spotsRemaining} SPOTS`
                : item.spotsLeft !== undefined
                ? `${item.spotsLeft} SPOTS`
                : item.badge}
            </span>
          )}
        </div>
      </span>
    )

    const handleClick = (e) => {
      if (item.onClick) {
        e.preventDefault()
        item.onClick(item)
      } else if (onTileClick) {
        e.preventDefault()
        onTileClick(item)
      }
    }

    const commonProps = {
      className: cx(tileClass, activeId === id && 'is-active'),
      'data-tile-id': id,
      'data-col': colIndex,
      onFocus: () => activate(id, colIndex),
      onBlur: release,
      onClick: handleClick,
    }

    if (item.href) {
      return (
        <a key={id} href={item.href} target="_blank" rel="noreferrer noopener" {...commonProps}>
          {inner}
        </a>
      )
    }

    return (
      <div key={id} tabIndex={0} role="button" aria-label={item.title ?? 'Expedition tile'} {...commonProps}>
        {inner}
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className={cx('relative h-full w-full overflow-hidden select-none', className)}
      style={cssVars}
      onPointerMove={handlePointerMove}
      onPointerEnter={() => {
        wallHoveredRef.current = true
      }}
      onPointerLeave={handlePointerLeaveWall}
      role="group"
      aria-label="Drifting expedition wall"
    >
      <div
        ref={planeRef}
        className="absolute left-1/2 top-1/2 flex cursor-pointer flex-row [transform-style:preserve-3d] [transform-origin:50%_50%] will-change-transform"
      >
        {columnItems.map((col, c) => {
          const meta = columnMeta[c]
          const copies = Array.from({ length: meta.copies })
          return (
            <div
              className="relative w-[calc(var(--dw-tile-w)+var(--dw-gap))] [transform-style:preserve-3d]"
              key={`col-${c}`}
            >
              <div
                className="flex flex-col [transform-style:preserve-3d] will-change-transform"
                ref={(el) => {
                  trackRefs.current[c] = el
                }}
              >
                {copies.map((_, copyIndex) =>
                  col.map((item, itemIndex) => renderTile(item, `${c}-${copyIndex}-${itemIndex}`, c))
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
