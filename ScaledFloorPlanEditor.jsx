import React, { useState, useRef, useEffect } from 'react';
import { Move, Trash2, RotateCw, Copy, Download, Ruler } from 'lucide-react';
import planImage from './1214_G_32-33_plan.png.webp';

const ScaledFloorPlanEditor = () => {
    const [objects, setObjects] = useState([]);
    const [selectedObject, setSelectedObject] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const [planDimensions, setPlanDimensions] = useState({ width: 1700, height: 1173 }); // fallback until image loads
    const [planWidthFt, setPlanWidthFt] = useState(30); // real-world width of visible plan in feet (one unit ~25–35 ft)
    const [scaleMultiplier, setScaleMultiplier] = useState(1); // 1 = exact; >1 = bigger objects to match plan
    const canvasRef = useRef(null);

    // Pixels per foot: from plan calibration, then multiplied so objects match drawn scale (e.g. bed vs tub)
    const scale = planDimensions.width > 0 && planWidthFt > 0
        ? (planDimensions.width / planWidthFt) * scaleMultiplier
        : 20;

    // Load image to get actual dimensions so canvas = 1:1 with plan (no stretch)
    useEffect(() => {
        const img = new Image();
        img.src = planImage;
        img.onload = () => {
            setPlanDimensions({ width: img.naturalWidth, height: img.naturalHeight });
        };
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

    const handleMouseDown = (e, obj) => {
        if (e.target.closest('.controls')) return;

        const rect = canvasRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        setSelectedObject(obj.id);
        setIsDragging(true);
        setDragOffset({
            x: x - obj.x,
            y: y - obj.y,
        });
    };

    const handleMouseMove = (e) => {
        if (!isDragging || selectedObject === null) return;

        const rect = canvasRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        setObjects(objects.map(obj =>
            obj.id === selectedObject
                ? { ...obj, x: x - dragOffset.x, y: y - dragOffset.y }
                : obj
        ));
    };

    const handleMouseUp = () => {
        setIsDragging(false);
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
                </div>
                <button
                    onClick={exportPlan}
                    className="ml-auto px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 transition flex items-center gap-2"
                >
                    <Download size={16} />
                    Export Plan
                </button>
            </div>

            <div className="flex flex-1 overflow-hidden">
                {/* Sidebar */}
                <div className="w-64 bg-white shadow-lg p-4 overflow-y-auto">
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

                {/* Canvas */}
                <div className="flex-1 p-4 overflow-auto bg-gray-50">
                    <div className="bg-white rounded-lg shadow-lg inline-block">
                        <div
                            ref={canvasRef}
                            className="relative flex-shrink-0"
                            style={{
                                width: planDimensions.width,
                                height: planDimensions.height,
                                backgroundImage: `url(${planImage})`,
                                backgroundSize: '100% 100%',
                                backgroundRepeat: 'no-repeat',
                                backgroundPosition: '0 0',
                            }}
                            onMouseMove={handleMouseMove}
                            onMouseUp={handleMouseUp}
                            onMouseLeave={handleMouseUp}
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
