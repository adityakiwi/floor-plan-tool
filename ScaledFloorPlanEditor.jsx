import React, { useState, useRef, useEffect } from 'react';
import { Move, Trash2, RotateCw, Copy, Download, Upload, Image as ImageIcon, Ruler, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import planImage from './1214_G_32-33_plan.png.webp';

const ScaledFloorPlanEditor = () => {
    const [objects, setObjects] = useState([]);
    const [selectedObject, setSelectedObject] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const [planImageSrc, setPlanImageSrc] = useState(null); // null = blank canvas; string = default or uploaded image URL
    const [planDimensions, setPlanDimensions] = useState({ width: 1200, height: 800 }); // blank default; updated when image loads
    const [planWidthFt, setPlanWidthFt] = useState(30); // real-world width of plan in feet — set this to determine scale
    const [scaleMultiplier, setScaleMultiplier] = useState(1); // 1 = exact; >1 = bigger objects to match plan
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [isPanning, setIsPanning] = useState(false);
    const panStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
    const zoomRef = useRef(zoom);
    const canvasRef = useRef(null);
    const viewportRef = useRef(null);
    const fileInputRef = useRef(null);
    const imageInputRef = useRef(null);
    zoomRef.current = zoom;

    // Pixels per foot: from plan calibration, then multiplied so objects match drawn scale (e.g. bed vs tub)
    const scale = planDimensions.width > 0 && planWidthFt > 0
        ? (planDimensions.width / planWidthFt) * scaleMultiplier
        : 20;

    const loadDefaultPlan = () => {
        const img = new Image();
        img.onload = () => {
            setPlanDimensions({ width: img.naturalWidth, height: img.naturalHeight });
            setPlanImageSrc(planImage);
        };
        img.onerror = () => alert('Could not load default plan.');
        img.src = planImage;
    };

    const handleUploadPlanImage = (e) => {
        const file = e?.target?.files?.[0];
        if (!file || !file.type.startsWith('image/')) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            const dataUrl = ev.target?.result;
            if (!dataUrl) return;
            const img = new Image();
            img.onload = () => {
                setPlanDimensions({ width: img.naturalWidth, height: img.naturalHeight });
                setPlanImageSrc(dataUrl);
            };
            img.onerror = () => alert('Could not load image.');
            img.src = dataUrl;
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    };

    const clearPlanImage = () => {
        setPlanImageSrc(null);
        setPlanDimensions({ width: 1200, height: 800 });
    };

    // Non-passive wheel so we can preventDefault and zoom instead of scroll (use ref for current zoom)
    useEffect(() => {
        const el = viewportRef.current;
        if (!el) return;
        const onWheel = (e) => {
            e.preventDefault();
            const r = el.getBoundingClientRect();
            const cursorX = e.clientX - r.left;
            const cursorY = e.clientY - r.top;
            const currentZoom = zoomRef.current;
            const delta = e.deltaY > 0 ? 0.9 : 1.1;
            const newZoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, currentZoom * delta));
            setPan(p => ({
                x: cursorX - (cursorX - p.x) * (newZoom / currentZoom),
                y: cursorY - (cursorY - p.y) * (newZoom / currentZoom),
            }));
            setZoom(newZoom);
        };
        el.addEventListener('wheel', onWheel, { passive: false });
        return () => el.removeEventListener('wheel', onWheel);
    }, []);


    // All dimensions in feet, converted to pixels based on scale
    const furnitureTypes = [
        // Living Room
        { name: '3-Seat Sofa', widthFt: 7, heightFt: 3, color: '#8B4513', category: 'Living' },
        { name: '2-Seat Loveseat', widthFt: 5, heightFt: 3, color: '#A0522D', category: 'Living' },
        { name: 'Armchair', widthFt: 3, heightFt: 3, color: '#A0522D', category: 'Living' },
        { name: 'Coffee Table', widthFt: 4, heightFt: 2, color: '#D2691E', category: 'Living' },
        { name: 'Side Table', widthFt: 1.5, heightFt: 1.5, color: '#CD853F', category: 'Living' },
        { name: 'TV Stand', widthFt: 5, heightFt: 1.5, color: '#8B7355', category: 'Living' },
        { name: 'Bookshelf', widthFt: 3, heightFt: 1, color: '#A0826D', category: 'Living' },

        // Dining
        { name: 'Dining Table (4p)', widthFt: 4, heightFt: 3, color: '#CD853F', category: 'Dining' },
        { name: 'Dining Table (6p)', widthFt: 6, heightFt: 3, color: '#CD853F', category: 'Dining' },
        { name: 'Dining Chair', widthFt: 1.5, heightFt: 1.5, color: '#A0522D', category: 'Dining' },

        // Bedroom
        { name: 'Queen Bed', widthFt: 5, heightFt: 6.67, color: '#DEB887', category: 'Bedroom' },
        { name: 'Full Bed', widthFt: 4.5, heightFt: 6.25, color: '#DEB887', category: 'Bedroom' },
        { name: 'Twin Bed', widthFt: 3.17, heightFt: 6.25, color: '#DEB887', category: 'Bedroom' },
        { name: 'Twin XL Bed', widthFt: 3.25, heightFt: 6.67, color: '#DEB887', category: 'Bedroom' },
        { name: 'Nightstand', widthFt: 1.5, heightFt: 1.5, color: '#D2B48C', category: 'Bedroom' },
        { name: 'Dresser', widthFt: 4, heightFt: 1.5, color: '#D2B48C', category: 'Bedroom' },

        // Office
        { name: 'Office Desk', widthFt: 5, heightFt: 2.5, color: '#556B2F', category: 'Office' },
        { name: 'L-Shaped Desk', widthFt: 5, heightFt: 5, color: '#556B2F', category: 'Office' },
        { name: 'Office Chair', widthFt: 2, heightFt: 2, color: '#2F4F4F', category: 'Office' },
        { name: 'Filing Cabinet', widthFt: 1.25, heightFt: 1.5, color: '#696969', category: 'Office' },
        { name: 'Bookshelf (tall)', widthFt: 3, heightFt: 1, color: '#8B7355', category: 'Office' },

        // Decor
        { name: 'Area Rug 5x7', widthFt: 5, heightFt: 7, color: '#DC143C', opacity: 0.3, category: 'Decor' },
        { name: 'Area Rug 8x10', widthFt: 8, heightFt: 10, color: '#DC143C', opacity: 0.3, category: 'Decor' },
        { name: 'Plant (Small)', widthFt: 1, heightFt: 1, color: '#228B22', category: 'Decor' },
        { name: 'Plant (Large)', widthFt: 2, heightFt: 2, color: '#228B22', category: 'Decor' },
        { name: 'Floor Lamp', widthFt: 1, heightFt: 1, color: '#FFD700', category: 'Decor' },
    ];

    const categories = [...new Set(furnitureTypes.map(f => f.category))];
    const [selectedCategory, setSelectedCategory] = useState('All');

    // Compute pixel size from feet + current scale. Rotation is applied via CSS transform.
    const getPixelSize = (obj) => ({
        widthPx: obj.widthFt * scale,
        heightPx: obj.heightFt * scale,
    });

    // Convert screen position to content (plan) coordinates (for object drag with pan/zoom)
    const screenToContent = (clientX, clientY) => {
        if (!viewportRef.current) return { x: 0, y: 0 };
        const r = viewportRef.current.getBoundingClientRect();
        return {
            x: (clientX - r.left - pan.x) / zoom,
            y: (clientY - r.top - pan.y) / zoom,
        };
    };

    const ZOOM_MIN = 0.25;
    const ZOOM_MAX = 3;

    const handleZoom = (delta, centerX, centerY) => {
        if (!viewportRef.current) return;
        const r = viewportRef.current.getBoundingClientRect();
        const cursorX = centerX - r.left;
        const cursorY = centerY - r.top;
        const newZoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom * delta));
        // Keep point under cursor fixed
        setPan(p => ({
            x: cursorX - (cursorX - p.x) * (newZoom / zoom),
            y: cursorY - (cursorY - p.y) * (newZoom / zoom),
        }));
        setZoom(newZoom);
    };

    const handleResetView = () => {
        setPan({ x: 0, y: 0 });
        setZoom(1);
    };

    const handleZoomIn = () => setZoom(z => Math.min(ZOOM_MAX, z * 1.25));
    const handleZoomOut = () => setZoom(z => Math.max(ZOOM_MIN, z / 1.25));

    const addObject = (type) => {
        const wPx = type.widthFt * scale;
        const hPx = type.heightFt * scale;
        const x = Math.max(0, (planDimensions.width - wPx) / 2);
        const y = Math.max(0, (planDimensions.height - hPx) / 2);
        const newObject = {
            id: Date.now(),
            ...type,
            x,
            y,
            rotation: 0,
        };
        setObjects([...objects, newObject]);
    };

    const handleCanvasBackgroundMouseDown = (e) => {
        if (e.target !== canvasRef.current) return; // only pan when clicking the plan background
        e.preventDefault();
        setIsPanning(true);
        panStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
    };

    const handleMouseDown = (e, obj) => {
        if (e.target.closest('.controls')) return;

        const { x, y } = screenToContent(e.clientX, e.clientY);
        setSelectedObject(obj.id);
        setIsDragging(true);
        setDragOffset({
            x: x - obj.x,
            y: y - obj.y,
        });
    };

    const handleMouseMove = (e) => {
        if (isPanning) {
            setPan({
                x: panStartRef.current.panX + (e.clientX - panStartRef.current.x),
                y: panStartRef.current.panY + (e.clientY - panStartRef.current.y),
            });
            return;
        }
        if (!isDragging || selectedObject === null) return;

        const { x, y } = screenToContent(e.clientX, e.clientY);
        setObjects(objects.map(obj =>
            obj.id === selectedObject
                ? { ...obj, x: x - dragOffset.x, y: y - dragOffset.y }
                : obj
        ));
    };

    const handleMouseUp = () => {
        setIsDragging(false);
        setIsPanning(false);
    };

    const rotateObject = (id) => {
        setObjects(objects.map(obj =>
            obj.id === id ? { ...obj, rotation: (obj.rotation + 90) % 360 } : obj
        ));
    };

    const duplicateObject = (obj) => {
        const { width, height, ...rest } = obj;
        const newObject = {
            ...rest,
            id: Date.now(),
            x: obj.x + 30,
            y: obj.y + 30,
        };
        setObjects([...objects, newObject]);
    };

    const deleteObject = (id) => {
        setObjects(objects.filter(obj => obj.id !== id));
        if (selectedObject === id) setSelectedObject(null);
    };

    const exportPlan = () => {
        const data = JSON.stringify(objects, null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'floor-plan.json';
        a.click();
        URL.revokeObjectURL(url);
    };

    const importPlan = (e) => {
        const file = e?.target?.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const data = JSON.parse(ev.target?.result || '[]');
                const list = Array.isArray(data) ? data : [];
                const valid = list.filter(o =>
                    typeof o.id !== 'undefined' && typeof o.x === 'number' && typeof o.y === 'number' &&
                    typeof o.widthFt === 'number' && typeof o.heightFt === 'number' && typeof o.name === 'string'
                ).map(o => ({
                    ...o,
                    id: typeof o.id === 'number' ? o.id : Date.now() + Math.random(),
                    rotation: typeof o.rotation === 'number' ? o.rotation % 360 : 0,
                    opacity: typeof o.opacity === 'number' ? o.opacity : 0.85,
                }));
                setObjects(valid);
                setSelectedObject(null);
            } catch (err) {
                console.error('Invalid plan file', err);
                alert('Could not load plan. Please use a valid floor-plan.json file.');
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    };

    const exportImage = () => {
        const w = planDimensions.width;
        const h = planDimensions.height;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const drawFurniture = () => {
            objects.forEach((obj) => {
                const widthPx = obj.widthFt * scale;
                const heightPx = obj.heightFt * scale;
                ctx.save();
                ctx.translate(obj.x + widthPx / 2, obj.y + heightPx / 2);
                ctx.rotate((obj.rotation * Math.PI) / 180);
                ctx.fillStyle = obj.color || '#888';
                ctx.globalAlpha = obj.opacity ?? 0.85;
                ctx.fillRect(-widthPx / 2, -heightPx / 2, widthPx, heightPx);
                ctx.strokeStyle = '#666';
                ctx.lineWidth = 1;
                ctx.strokeRect(-widthPx / 2, -heightPx / 2, widthPx, heightPx);
                ctx.restore();
            });
            canvas.toBlob((blob) => {
                if (!blob) return;
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'floor-plan.png';
                a.click();
                URL.revokeObjectURL(url);
            }, 'image/png');
        };
        if (planImageSrc) {
            const img = new Image();
            img.onload = () => {
                ctx.drawImage(img, 0, 0, w, h);
                drawFurniture();
            };
            img.onerror = () => alert('Could not export image.');
            img.src = planImageSrc;
        } else {
            ctx.fillStyle = '#f5f5f5';
            ctx.fillRect(0, 0, w, h);
            drawFurniture();
        }
    };

    const filteredFurniture = selectedCategory === 'All'
        ? furnitureTypes
        : furnitureTypes.filter(f => f.category === selectedCategory);

    return (
        <div className="w-full h-screen bg-gray-100 flex flex-col">
            {/* Top Controls */}
            <div className="bg-white shadow p-4 flex items-center gap-4">
                <div className="flex items-center gap-4 flex-wrap">
                    <Ruler size={20} />
                    <div className="flex items-center gap-2">
                        <label className="text-sm font-medium">Plan width (ft):</label>
                        <input
                            type="number"
                            min="10"
                            max="200"
                            step="1"
                            value={planWidthFt}
                            onChange={(e) => setPlanWidthFt(Number(e.target.value) || 30)}
                            className="w-16 px-2 py-1 border rounded text-sm"
                            title="Width of the floor plan in real feet (e.g. 30 for one apartment)"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <label className="text-sm font-medium">Object size:</label>
                        <input
                            type="range"
                            min="0.5"
                            max="2"
                            step="0.1"
                            value={scaleMultiplier}
                            onChange={(e) => setScaleMultiplier(Number(e.target.value))}
                            className="w-24"
                            title="Make furniture bigger or smaller to match the plan (e.g. bed should be much larger than tub)"
                        />
                        <span className="text-sm w-12">{scaleMultiplier.toFixed(1)}×</span>
                    </div>
                    <span className="text-sm text-gray-600">
                        {scale.toFixed(0)} px/ft
                    </span>
                    <div className="flex items-center gap-1 border-l pl-4 ml-2">
                        <span className="text-sm font-medium mr-1">View:</span>
                        <button type="button" onClick={handleZoomIn} className="p-1.5 border rounded hover:bg-gray-100" title="Zoom in">
                            <ZoomIn size={18} />
                        </button>
                        <button type="button" onClick={handleZoomOut} className="p-1.5 border rounded hover:bg-gray-100" title="Zoom out">
                            <ZoomOut size={18} />
                        </button>
                        <button type="button" onClick={handleResetView} className="p-1.5 border rounded hover:bg-gray-100" title="Reset pan and zoom">
                            <Maximize2 size={18} />
                        </button>
                        <span className="text-sm text-gray-500 ml-1">{Math.round(zoom * 100)}%</span>
                    </div>
                </div>
                <div className="ml-auto flex items-center gap-2">
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".json,application/json"
                        className="hidden"
                        onChange={importPlan}
                    />
                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded hover:bg-gray-50 transition flex items-center gap-2"
                    >
                        <Upload size={16} />
                        Import Plan
                    </button>
                    <button
                        onClick={exportPlan}
                        className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 transition flex items-center gap-2"
                    >
                        <Download size={16} />
                        Export Plan
                    </button>
                    <button
                        onClick={exportImage}
                        className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition flex items-center gap-2"
                    >
                        <ImageIcon size={16} />
                        Export Image
                    </button>
                </div>
            </div>

            <div className="flex flex-1 overflow-hidden">
                {/* Sidebar */}
                <div className="w-64 bg-white shadow-lg p-4 overflow-y-auto">
                    <h2 className="text-xl font-bold mb-2">Floor plan</h2>
                    <div className="mb-4 space-y-2">
                        <input
                            ref={imageInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleUploadPlanImage}
                        />
                        <button
                            type="button"
                            onClick={loadDefaultPlan}
                            className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded text-sm hover:bg-gray-200 transition"
                        >
                            Use default plan
                        </button>
                        <button
                            type="button"
                            onClick={() => imageInputRef.current?.click()}
                            className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded text-sm hover:bg-gray-200 transition flex items-center justify-center gap-2"
                        >
                            <Upload size={14} />
                            Upload your plan
                        </button>
                        {planImageSrc && (
                            <button
                                type="button"
                                onClick={clearPlanImage}
                                className="w-full px-3 py-2 text-red-600 border border-red-300 rounded text-sm hover:bg-red-50 transition"
                            >
                                Clear plan image
                            </button>
                        )}
                        <p className="text-xs text-gray-500 mt-1">
                            Set &quot;Plan width (ft)&quot; above to match your plan so furniture scales correctly.
                        </p>
                    </div>

                    <h2 className="text-xl font-bold mb-4">Furniture</h2>

                    {/* Category Filter */}
                    <div className="mb-4">
                        <select
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                            className="w-full p-2 border rounded"
                        >
                            <option value="All">All Categories</option>
                            {categories.map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-2">
                        {filteredFurniture.map((type, idx) => (
                            <button
                                key={idx}
                                onClick={() => addObject(type)}
                                className="w-full p-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition text-xs flex flex-col items-start"
                            >
                                <span className="font-semibold">{type.name}</span>
                                <span className="text-xs opacity-80">
                                    {type.widthFt}' × {type.heightFt}'
                                </span>
                            </button>
                        ))}
                    </div>

                    {selectedObject && (
                        <div className="mt-6 pt-6 border-t">
                            <h3 className="font-bold mb-2 text-sm">Selected Object</h3>
                            {(() => {
                                const obj = objects.find(o => o.id === selectedObject);
                                return obj ? (
                                    <div className="text-xs text-gray-600">
                                        <p className="font-semibold">{obj.name}</p>
                                        <p>{obj.widthFt}' × {obj.heightFt}'</p>
                                        <p>Rotation: {obj.rotation}°</p>
                                    </div>
                                ) : null;
                            })()}
                        </div>
                    )}
                </div>

                {/* Canvas viewport: pan and zoom; floor plan is fixed inside, you move around it */}
                <div
                    ref={viewportRef}
                    className="flex-1 min-h-0 overflow-hidden bg-gray-50 flex items-center justify-center"
                    style={{ cursor: isPanning ? 'grabbing' : 'grab' }}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                >
                    <div
                        className="flex-shrink-0 origin-top-left"
                        style={{
                            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                        }}
                    >
                        <div
                            ref={canvasRef}
                            className="relative flex-shrink-0"
                            style={{
                                width: planDimensions.width,
                                height: planDimensions.height,
                                backgroundColor: planImageSrc ? undefined : '#e8e8e8',
                                backgroundImage: planImageSrc ? `url(${planImageSrc})` : 'none',
                                backgroundSize: '100% 100%',
                                backgroundRepeat: 'no-repeat',
                                backgroundPosition: '0 0',
                            }}
                            onMouseDown={handleCanvasBackgroundMouseDown}
                        >
                            {objects.map((obj) => {
                                const { widthPx, heightPx } = getPixelSize(obj);
                                return (
                                <div
                                    key={obj.id}
                                    className={`absolute cursor-move z-10 ${selectedObject === obj.id ? 'ring-2 ring-blue-500' : ''}`}
                                    style={{
                                        left: `${obj.x}px`,
                                        top: `${obj.y}px`,
                                        width: `${widthPx}px`,
                                        height: `${heightPx}px`,
                                        transform: `rotate(${obj.rotation}deg)`,
                                        transformOrigin: 'center center',
                                    }}
                                    onMouseDown={(e) => handleMouseDown(e, obj)}
                                >
                                    <div
                                        className="w-full h-full rounded shadow-md flex items-center justify-center text-xs text-white font-semibold border border-gray-400"
                                        style={{
                                            backgroundColor: obj.color,
                                            opacity: obj.opacity || 0.85,
                                        }}
                                    >
                                        <div className="text-center px-1" style={{ fontSize: '10px' }}>
                                            {obj.name}
                                        </div>
                                    </div>

                                    {selectedObject === obj.id && (
                                        <div className="controls absolute -top-10 left-1/2 transform -translate-x-1/2 flex gap-1 bg-white rounded shadow-lg p-1 border border-gray-300">
                                            <button
                                                onClick={() => rotateObject(obj.id)}
                                                className="p-1.5 hover:bg-gray-100 rounded"
                                                title="Rotate 90°"
                                            >
                                                <RotateCw size={16} />
                                            </button>
                                            <button
                                                onClick={() => duplicateObject(obj)}
                                                className="p-1.5 hover:bg-gray-100 rounded"
                                                title="Duplicate"
                                            >
                                                <Copy size={16} />
                                            </button>
                                            <button
                                                onClick={() => deleteObject(obj.id)}
                                                className="p-1.5 hover:bg-red-100 text-red-600 rounded"
                                                title="Delete"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ScaledFloorPlanEditor;
