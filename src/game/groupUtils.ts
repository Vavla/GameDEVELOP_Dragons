import Phaser from 'phaser';

/**
 * Удаляет из группы объекты, для которых predicate вернул true, и возвращает
 * их количество. Обход идёт по копии списка, поэтому удаление во время цикла
 * безопасно. Общий путь очистки (улетевшие за экран объекты, зона щита) для
 * подсистем поля.
 */
export function destroyWhere(
  group: Phaser.Physics.Arcade.Group,
  predicate: (item: Phaser.GameObjects.Image) => boolean,
): number {
  let removed = 0;
  for (const child of [...group.getChildren()]) {
    const item = child as Phaser.GameObjects.Image;
    if (predicate(item)) {
      item.destroy();
      removed += 1;
    }
  }
  return removed;
}
