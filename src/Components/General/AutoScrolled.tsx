import type React from 'react';
import { cloneElement, useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/utils';

interface AutoScrolledProps<T extends HTMLElement = HTMLDivElement>
    extends React.ComponentProps<'div'> {
    element: React.ReactElement<
        React.HTMLAttributes<T> & React.RefAttributes<T>
    >;

    speed?: number; // pixels per second
    inversePause?: boolean; // only plays when not hovered
    isPausable?: boolean; // pauses when hovered
}

const SCROLLED_GAP_PX = 16;

export const AutoScrolled = <T extends HTMLElement = HTMLDivElement>({
    element,
    className,
    speed = 100,
    inversePause = false,
    isPausable = true,
    ...props
}: AutoScrolledProps<T>) => {
    const elementRef = useRef<T | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const scrollBoxRef = useRef<HTMLDivElement | null>(null);

    const scrollPosRef = useRef(0);
    const scrollPauseRef = useRef(false);

    const [metrics, setMetrics] = useState({
        elementWidth: 0,
        shouldScroll: false,
    });

    useEffect(() => {
        const container = containerRef.current;
        const innerElement = elementRef.current;

        if (container === null || innerElement === null) return;

        const updateMetrics = () => {
            const nextWidth = innerElement.clientWidth;
            const nextShouldScroll = container.clientWidth < nextWidth;

            setMetrics((prev) => {
                if (
                    prev.elementWidth === nextWidth &&
                    prev.shouldScroll === nextShouldScroll
                ) {
                    return prev;
                }
                return {
                    elementWidth: nextWidth,
                    shouldScroll: nextShouldScroll,
                };
            });
        };

        updateMetrics();

        const observer = new ResizeObserver(updateMetrics);
        observer.observe(container);
        observer.observe(innerElement);

        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const scrollBox = scrollBoxRef.current;
        if (!metrics.shouldScroll || scrollBox === null) {
            scrollPosRef.current = 0;
            if (scrollBox !== null) scrollBox.scrollLeft = 0;
            return;
        }

        let id: number;
        let lastTime = performance.now();
        const loopOffset = metrics.elementWidth + SCROLLED_GAP_PX;

        const move = (deltaTime: number) => {
            if (inversePause !== scrollPauseRef.current && isPausable) {
                return;
            }
            scrollPosRef.current += speed * deltaTime;
            if (scrollPosRef.current >= loopOffset) {
                scrollPosRef.current -= loopOffset;
            }

            scrollBox.scrollLeft = scrollPosRef.current;
        };

        const step = (now: number) => {
            const deltaTime = (now - lastTime) / 1000;
            lastTime = now;
            move(deltaTime);
            id = requestAnimationFrame(step);
        };

        id = requestAnimationFrame(step);

        return () => cancelAnimationFrame(id);
    }, [
        metrics.shouldScroll,
        metrics.elementWidth,
        speed,
        isPausable,
        inversePause,
    ]);

    const handlePointerEnter = () => {
        scrollPauseRef.current = true;
    };

    const handlePointerExit = () => {
        scrollPauseRef.current = false;
    };

    const mergedClassName = cn(element.props.className, 'block text-nowrap');

    const primaryElm = cloneElement(element, {
        ref: elementRef,
        className: mergedClassName,
    });

    const duplicateElm = cloneElement(element, {
        className: mergedClassName,
        'aria-hidden': true,
    });

    return (
        <div
            className='relative min-w-0 w-full'
            onPointerEnter={handlePointerEnter}
            onPointerLeave={handlePointerExit}
        >
            <div
                {...props}
                ref={containerRef}
                className={cn(
                    className,
                    'overflow-hidden flex justify-center w-full',
                    metrics.shouldScroll && 'opacity-0',
                )}
            >
                {primaryElm}
            </div>
            {metrics.shouldScroll && (
                <div
                    className='absolute inset-0 overflow-hidden'
                    ref={scrollBoxRef}
                >
                    <div
                        style={{ gap: `${SCROLLED_GAP_PX}px` }}
                        className='text-nowrap flex'
                    >
                        {primaryElm}
                        {duplicateElm}
                    </div>
                </div>
            )}
        </div>
    );
};
