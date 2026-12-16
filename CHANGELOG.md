# Dec 15, 2026

## Updated

### Member and gym access
- Members can read their own records. Trainers can read and edit assigned members' non-financial records and remain blocked from fees.
- Gym access is checked for member records and their related payments, meals, workouts, weight logs, and notices.
- Local database tests cover member, trainer, and second-gym access, with fixtures that verify both permitted and denied requests.
([FIT-30](https://inraasolution.atlassian.net/browse/FIT-30))

### Trainer financial access
- Once the database migration is applied, trainers cannot read fee plans, member billing fields, payments, payment notices, or salaries.
- The trainer console keeps billing, fees, and salaries out of its navigation. Client performance shows fitness and attendance without fee status.
- Trainers retain their existing member roster and can still edit body and goal details.
- During rollout, the trainer app can still load the roster and save body and goal details against the previous schema. These requests use non-financial fields only.
([FIT-28](https://inraasolution.atlassian.net/browse/FIT-28))