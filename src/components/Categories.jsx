import { displayCardName, groupCategories, normalizeCustomCategories, percentLabel, productForCard } from '../lib/format.js'

export function Categories({ cards }) {
  const programs = cards
    .map((card) => ({ card, product: productForCard(card) }))
    .filter((item) => item.product && (!item.product.custom || normalizeCustomCategories(item.card.customCategories).length))

  return (
    <section className="panel rewards-map">
      <div className="panel-head">
        <div>
          <p className="eyebrow">Cashback map</p>
          <h2>Auto-driven by card</h2>
        </div>
      </div>
      {programs.length === 0 ? (
        <p className="muted">Add a hubbybank millenyeah or hatsunbank liveitup card and their categories appear here.</p>
      ) : (
        programs.map(({ card, product }) => (
          <div className="program" key={card.id}>
            <div className="program-head">
              <strong>{displayCardName(card)}</strong>
              <span>{product.blurb}</span>
            </div>
            {groupCategories(product.categories).map((group) => (
              <div key={`${card.id}-${group.label}`}>
                <p className="eyebrow">{group.label}</p>
                <div className="tag-wrap">
                  {group.items.map((item) => (
                    <span className={`tag ${item.rate ? 'live' : ''}`} key={item.id} title={item.hint || `${percentLabel(item.rate)} cashback`}>
                      <span>{item.name}</span>
                      <em>{percentLabel(item.rate)}</em>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ))
      )}
    </section>
  )
}
