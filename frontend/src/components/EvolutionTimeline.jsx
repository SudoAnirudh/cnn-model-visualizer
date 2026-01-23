import React from 'react';
import { motion } from 'framer-motion';
import { clsx } from 'clsx';

const MODELS = [
    { id: "lenet", name: "LeNet", year: 1998 },
    { id: "alexnet", name: "AlexNet", year: 2012 },
    { id: "vgg16", name: "VGG-16", year: 2014 },
    { id: "resnet18", name: "ResNet-18", year: 2015 },
    { id: "mobilenet_v2", name: "MobileNet", year: 2018 }
];

const EvolutionTimeline = ({ selected, onSelect }) => {
    return (
        <div className="bg-card/80 backdrop-blur-md rounded-full border border-gray-700 p-2 flex justify-between items-center shadow-lg relative">
            {MODELS.map((model) => {
                const isSelected = selected === model.id;
                return (
                    <button
                        key={model.id}
                        onClick={() => onSelect(model.id)}
                        className={clsx(
                            "relative px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 z-10 flex flex-col items-center gap-0.5 min-w-[80px]",
                            isSelected ? "text-white" : "text-gray-400 hover:text-gray-200"
                        )}
                    >
                        <span className="text-[10px] uppercase tracking-wider opacity-60 font-semibold">{model.year}</span>
                        <span className="leading-tight">{model.name}</span>

                        {isSelected && (
                            <motion.div
                                layoutId="highlight"
                                className="absolute inset-0 bg-blue-600 rounded-full -z-10 shadow-[0_0_15px_rgba(37,99,235,0.5)]"
                                initial={false}
                                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                            />
                        )}
                    </button>
                )
            })}
        </div>
    );
};

export default EvolutionTimeline;
