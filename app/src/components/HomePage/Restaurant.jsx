import React from "react";
import { BsStarFill } from "react-icons/bs";
import { FiArrowRight } from "react-icons/fi";
import { useNavigate } from "react-router-dom";

const FALLBACK = "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/Good_Food_Display_-_NCI_Visuals_Online.jpg/640px-Good_Food_Display_-_NCI_Visuals_Online.jpg";

function Restaurant({ restaurantId, restaurantImage, restaurantName, rating, style }) {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      onClick={() => navigate(`/${restaurantId}`)}
      style={style}
      className="card card-hover group w-full text-left overflow-hidden animate-slide-up"
    >
      <div className="relative h-44 lg:h-48 overflow-hidden bg-gray-100">
        <img
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          src={restaurantImage || FALLBACK}
          onError={(e) => { e.currentTarget.src = FALLBACK; }}
          alt={restaurantName}
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>

      <div className="px-4 py-3 flex justify-between items-center gap-2">
        <div className="min-w-0">
          <h2 className="text-lg font-bold truncate">{restaurantName}</h2>
          <p className="text-sm text-gray-500 flex items-center gap-1 group-hover:text-brand transition-colors">
            View menu <FiArrowRight className="transition-transform group-hover:translate-x-1" />
          </p>
        </div>
        <span className="shrink-0 bg-green-600 py-1 px-2 text-white text-sm rounded-lg flex items-center gap-1 font-semibold">
          {rating} <BsStarFill size={11} />
        </span>
      </div>
    </button>
  );
}

export default Restaurant;
