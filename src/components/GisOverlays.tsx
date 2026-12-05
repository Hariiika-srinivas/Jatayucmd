import React, {useEffect, useRef} from 'react';
import {useMap} from '@vis.gl/react-google-maps';
import {LatLngPoint} from '../types';

interface GisPolygonProps {
  paths: LatLngPoint[] | LatLngPoint[][];
  fillColor: string;
  fillOpacity: number;
  strokeColor: string;
  strokeWeight?: number;
  strokeOpacity?: number;
  zIndex?: number;
  clickable?: boolean;
  onClick?: () => void;
}

export const GisPolygon: React.FC<GisPolygonProps> = ({
  paths,
  fillColor,
  fillOpacity,
  strokeColor,
  strokeWeight = 2,
  strokeOpacity = 0.9,
  zIndex = 10,
  clickable = false,
  onClick,
}) => {
  const map = useMap();
  const polygonRef = useRef<google.maps.Polygon | null>(null);
  const onClickRef = useRef(onClick);
  onClickRef.current = onClick;

  useEffect(() => {
    if (!map) return;

    const poly = new google.maps.Polygon({
      paths,
      fillColor,
      fillOpacity,
      strokeColor,
      strokeWeight,
      strokeOpacity,
      zIndex,
      clickable,
      map,
    });
    polygonRef.current = poly;

    let listener: google.maps.MapsEventListener | null = null;
    if (clickable) {
      listener = poly.addListener('click', () => {
        onClickRef.current?.();
      });
    }

    return () => {
      listener?.remove();
      poly.setMap(null);
      polygonRef.current = null;
    };
  }, [
    map,
    paths,
    fillColor,
    fillOpacity,
    strokeColor,
    strokeWeight,
    strokeOpacity,
    zIndex,
    clickable,
  ]);

  return null;
};

interface GisPolylineProps {
  path: LatLngPoint[];
  strokeColor: string;
  strokeWeight?: number;
  strokeOpacity?: number;
  dashed?: boolean;
  zIndex?: number;
}

export const GisPolyline: React.FC<GisPolylineProps> = ({
  path,
  strokeColor,
  strokeWeight = 3,
  strokeOpacity = 0.9,
  dashed = false,
  zIndex = 15,
}) => {
  const map = useMap();
  const polylineRef = useRef<google.maps.Polyline | null>(null);

  useEffect(() => {
    if (!map) return;

    const icons: google.maps.IconSequence[] | undefined = dashed
      ? [
          {
            icon: {
              path: 'M 0,-1 0,1',
              strokeOpacity: 1,
              scale: 3,
            },
            offset: '0',
            repeat: '16px',
          },
        ]
      : undefined;

    const line = new google.maps.Polyline({
      path,
      strokeColor,
      strokeWeight,
      strokeOpacity: dashed ? 0 : strokeOpacity,
      icons,
      zIndex,
      clickable: false,
      map,
    });
    polylineRef.current = line;

    return () => {
      line.setMap(null);
      polylineRef.current = null;
    };
  }, [map, path, strokeColor, strokeWeight, strokeOpacity, dashed, zIndex]);

  return null;
};

interface GisCircleProps {
  center: LatLngPoint;
  radius: number;
  fillColor: string;
  fillOpacity: number;
  strokeColor: string;
  strokeWeight?: number;
  strokeOpacity?: number;
  zIndex?: number;
}

export const GisCircle: React.FC<GisCircleProps> = ({
  center,
  radius,
  fillColor,
  fillOpacity,
  strokeColor,
  strokeWeight = 1.5,
  strokeOpacity = 0.75,
  zIndex = 12,
}) => {
  const map = useMap();
  const circleRef = useRef<google.maps.Circle | null>(null);

  useEffect(() => {
    if (!map) return;

    const circle = new google.maps.Circle({
      center,
      radius,
      fillColor,
      fillOpacity,
      strokeColor,
      strokeWeight,
      strokeOpacity,
      zIndex,
      clickable: false,
      map,
    });
    circleRef.current = circle;

    return () => {
      circle.setMap(null);
      circleRef.current = null;
    };
  }, [
    map,
    center,
    radius,
    fillColor,
    fillOpacity,
    strokeColor,
    strokeWeight,
    strokeOpacity,
    zIndex,
  ]);

  return null;
};
