'use client';
import {useState,type KeyboardEvent} from 'react';
export function useChartSelection(count:number){const [selected,setSelected]=useState(0),active=Math.min(selected,Math.max(0,count-1));function keyboard(event:KeyboardEvent,index:number){if(['Enter',' ','ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();setSelected(event.key==='Home'?0:event.key==='End'?count-1:event.key==='ArrowLeft'?Math.max(0,index-1):event.key==='ArrowRight'?Math.min(count-1,index+1):index);}}return {active,setActive:setSelected,keyboard};}
// Selection remains available through hover, touch and keyboard on each plot.
export function ChartNavigator(_props:{count:number;active:number;onChange:(value:number)=>void;label:string}){return null;}
