const express = require('express')
const router = express.Router()
const conn = require('../mariadb')
const { body, param, validationResult } = require('express-validator')
router.use(express.json())

const validate = (req, res, next) => {
  const err = validationResult(req)

  if (err.isEmpty()) {
    return next()
  } else {
    return res.status(400).json(err.array())
  }


}

router.route('/')
  // 개별 채널 생성  
  .post(
    [
      body('userId').notEmpty().isInt().withMessage("숫자 입력하자!"),
      body('name').notEmpty().isString().withMessage('문자 입력 필요'),
      validate
    ]
    , (req, res) => {

      const { userId, name } = req.body

      let sql = 'insert into channels (name, user_id) values (?, ?)'
      conn.query(sql, [name, userId], (err, results) => {
        if (err) {
          res.status(500).json({ message: err.message })
        } else {
          res.status(201).json({ message: `${userId}님, (${name})채널이 생성되었습니다.` })
        }
      })
    })
  // 채널 전체 조회
  .get(
    [
      body('userId').notEmpty().isInt().withMessage('숫자 입력하자!'),
      validate,
    ]
    , (req, res) => {

      const { userId } = req.body

      let sql = 'select * from channels where user_id = ?'
      conn.query(sql, userId, (err, results) => {
        if (err) {
          return res.status(500).json({ message: '서버 오류', error: err.message })
        }

        if (results.length) {
          return res.status(200).json(results)
        } else {
          return res.status(200).json([])
        }
      })
    })

router.route('/:id')
  // 개별 채널 수정
  .put(
    [
      param('id').notEmpty().withMessage('채널id 필요'),
      body('name').notEmpty().withMessage('채널명 필요'),
      validate
    ]
    , (req, res) => {

      const { id } = req.params
      const { name: newTitle } = req.body

      conn.query('update channels set name = ? where id = ?', [newTitle, id], (err, results) => {
        if (err) {
          return res.status(500).json({ message: '서버 오류', error: err.message })
        }

        if (results.affectedRows === 0) {
          return res.status(404).json({ message: '해당 채널을 찾을 수 없습니다.' })
        }

        return res.status(200).json(results)
      })
    })
  // 개별 채널 삭제
  .delete(
    [
      param('id').notEmpty().withMessage('채널id 필요'),
      validate
    ]
    , (req, res) => {

      const { id } = req.params

      let sql = 'delete from channels where id = ?'
      conn.query(sql, id, (err, results) => {
        if (err) {
          return res.status(500).json({ message: '서버 오류', error: err.message })
        }
        return res.status(200).json(results)
      })
    })
  // 개별 채널 조회
  .get(
    [
      param('id').notEmpty().withMessage('채널id 필요'),
      validate
    ]
    , (req, res) => {

      const { id } = req.params

      let sql = 'select * from channels where id = ?'
      conn.query(sql, id, (err, results) => {
        if (err) {
          return res.status(500).json({ message: '서버 오류', error: err.message })
        }

        const channel = results[0]
        if (channel) {
          return res.status(200).json(channel)
        } else {
          return res.status(404).json({ message: `해당 채널(${id})을 찾을 수 없습니다.` })
        }
      })
    })

module.exports = router