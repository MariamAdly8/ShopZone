'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { formatRelativeTime, formatRating } from '@/utils/formatters';
import Button from '@/components/ui/Button';
import styles from './ProductReviews.module.css';

function StarPicker({ value, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <div className={styles.starPicker}>
      {[1,2,3,4,5].map((star) => (
        <button
          key={star}
          type="button"
          className={`${styles.starBtn} ${star <= (hover || value) ? styles.starBtnFilled : ''}`}
          onMouseEnter={() => setHover(star)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(star)}
          aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
        >★</button>
      ))}
    </div>
  );
}

function RatingBar({ label, count, total }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className={styles.ratingBar}>
      <span className={styles.ratingBarLabel}>{label}★</span>
      <div className={styles.ratingBarTrack}>
        <div className={styles.ratingBarFill} style={{ width: `${pct}%` }} />
      </div>
      <span className={styles.ratingBarCount}>{count}</span>
    </div>
  );
}

export default function ProductReviews({ productId, reviews: initialReviews = [], rating }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [reviews, setReviews] = useState(initialReviews);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ rating: 0, body: '' });

  const total = reviews.length;
  const distrib = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => Math.round(r.rating) === star).length,
  }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.rating) { toast.error('Please select a rating'); return; }
    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, ...form }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setReviews((prev) => [data.review, ...prev]);
      setShowForm(false);
      setForm({ rating: 0, body: '' });
      toast.success('Review submitted!');
    } catch (err) {
      toast.error(err.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={styles.reviews}>
      <div className={styles.header}>
        <h2 className={styles.heading}>Customer Reviews</h2>
        {user && (
          <Button variant="outline" size="sm" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Cancel' : 'Write a Review'}
          </Button>
        )}
      </div>

      {total > 0 && (
        <div className={styles.summary}>
          <div className={styles.summaryScore}>
            <span className={styles.scoreNumber}>{formatRating(rating?.average || 0)}</span>
            <div className={styles.scoreStars}>
              {[1,2,3,4,5].map((s) => (
                <span key={s} className={`${styles.scoreStar} ${s <= Math.round(rating?.average || 0) ? styles.scoreStarFilled : ''}`}>★</span>
              ))}
            </div>
            <span className={styles.scoreCount}>{total} review{total !== 1 ? 's' : ''}</span>
          </div>
          <div className={styles.distribution}>
            {distrib.map(({ star, count }) => (
              <RatingBar key={star} label={star} count={count} total={total} />
            ))}
          </div>
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className={styles.form}>
          <h3 className={styles.formTitle}>Your Review</h3>
          <div className={styles.formField}>
            <label className={styles.formLabel}>Rating *</label>
            <StarPicker value={form.rating} onChange={(r) => setForm({ ...form, rating: r })} />
          </div>
          <div className={styles.formField}>
            <label className={styles.formLabel}>Review</label>
            <textarea
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              placeholder="What did you like or dislike?"
              className={styles.formTextarea}
              rows={4}
              maxLength={2000}
            />
          </div>
          <Button type="submit" loading={submitting} fullWidth>Submit Review</Button>
        </form>
      )}

      {/* Reviews list */}
      {total === 0 && !showForm && (
        <p className={styles.noReviews}>
          No reviews yet.{user ? ' Be the first to share your thoughts!' : ' Sign in to leave a review.'}
        </p>
      )}

      <div className={styles.list}>
        {reviews.map((review) => (
          <div key={review._id} className={styles.review}>
            <div className={styles.reviewHeader}>
              <div className={styles.reviewer}>
                <div className={styles.avatar}>
                  {review.user?.name?.[0]?.toUpperCase() || 'U'}
                </div>
                <div>
                  <p className={styles.reviewerName}>{review.user?.name || 'Anonymous'}</p>
                  <p className={styles.reviewDate}>{formatRelativeTime(review.createdAt)}</p>
                </div>
              </div>
              <div className={styles.reviewRating}>
                {[1,2,3,4,5].map((s) => (
                  <span key={s} className={`${styles.star} ${s <= review.rating ? styles.starFilled : ''}`}>★</span>
                ))}
                {review.isVerifiedPurchase && (
                  <span className={styles.verified}>✓ Verified</span>
                )}
              </div>
            </div>
            {review.body && <p className={styles.reviewBody}>{review.body}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}